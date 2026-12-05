use std::path::{Path, PathBuf};
#[cfg(target_os = "windows")]
use std::sync::mpsc;
#[cfg(target_os = "windows")]
use std::time::Duration;

#[cfg(target_os = "windows")]
use tauri::WebviewWindow;

#[cfg(target_os = "windows")]
use webview2_com::Microsoft::Web::WebView2::Win32::{ICoreWebView2Environment6, ICoreWebView2_7};
#[cfg(target_os = "windows")]
use webview2_com::PrintToPdfCompletedHandler;
#[cfg(target_os = "windows")]
use windows::core::{Interface, HSTRING, PCWSTR};

use tauri::{Emitter, Manager};

fn is_supported_text_path(path: &Path) -> bool {
    path.extension()
        .and_then(|extension| extension.to_str())
        .map(|extension| {
            matches!(
                extension.to_ascii_lowercase().as_str(),
                "md" | "markdown" | "txt"
            )
        })
        .unwrap_or(false)
}

#[tauri::command]
fn read_document_text(path: String) -> Result<String, String> {
    let path = PathBuf::from(path);
    if !is_supported_text_path(&path) {
        return Err("仅支持打开 .md、.markdown 或 .txt 文件".to_string());
    }
    let contents = std::fs::read_to_string(&path)
        .map_err(|error| format!("无法读取 {}：{error}", path.display()))?;
    Ok(contents
        .strip_prefix('\u{feff}')
        .unwrap_or(&contents)
        .to_string())
}

#[tauri::command]
fn write_document_text(path: String, contents: String) -> Result<(), String> {
    let path = PathBuf::from(path);
    let has_extension = path.extension().is_some();
    if has_extension && !is_supported_text_path(&path) {
        return Err("仅支持保存 .md、.markdown 或 .txt 文件".to_string());
    }
    std::fs::write(&path, contents).map_err(|error| format!("无法保存 {}：{error}", path.display()))
}

#[cfg(target_os = "windows")]
#[tauri::command]
async fn export_pdf(window: WebviewWindow, path: String) -> Result<(), String> {
    let (sender, receiver) = mpsc::channel::<Result<(), String>>();
    let setup_sender = sender.clone();

    window
        .with_webview(move |webview| unsafe {
            let result = (|| -> Result<(), String> {
                let wide_path = HSTRING::from(path);
                let pcwstr = PCWSTR::from_raw(wide_path.as_ptr());

                let environment: ICoreWebView2Environment6 = webview
                    .environment()
                    .cast()
                    .map_err(|error| format!("当前 WebView2 不支持 PDF 导出：{error}"))?;
                let settings = environment
                    .CreatePrintSettings()
                    .map_err(|error| format!("创建 PDF 打印设置失败：{error}"))?;
                // A4 portrait, in inches.
                settings.SetPageWidth(8.27).map_err(|e| e.to_string())?;
                settings.SetPageHeight(11.69).map_err(|e| e.to_string())?;
                settings.SetMarginTop(0.5).map_err(|e| e.to_string())?;
                settings.SetMarginBottom(0.5).map_err(|e| e.to_string())?;
                settings.SetMarginLeft(0.5).map_err(|e| e.to_string())?;
                settings.SetMarginRight(0.5).map_err(|e| e.to_string())?;
                settings
                    .SetShouldPrintBackgrounds(true)
                    .map_err(|e| e.to_string())?;
                settings
                    .SetShouldPrintHeaderAndFooter(false)
                    .map_err(|e| e.to_string())?;

                let core: ICoreWebView2_7 = webview
                    .controller()
                    .CoreWebView2()
                    .and_then(|core| core.cast())
                    .map_err(|error| format!("无法访问 WebView2 PDF 接口：{error}"))?;

                let completed =
                    PrintToPdfCompletedHandler::create(Box::new(move |result, succeeded| {
                        let message = match (result, succeeded) {
                            (Ok(()), true) => Ok(()),
                            (Err(error), _) => Err(format!("PDF 导出失败：{error}")),
                            _ => Err("PDF 导出未完成，请重试。".to_string()),
                        };
                        let _ = sender.send(message);
                        Ok(())
                    }));

                core.PrintToPdf(pcwstr, &settings, &completed)
                    .map_err(|error| format!("启动 PDF 导出失败：{error}"))
            })();

            if let Err(error) = result {
                let _ = setup_sender.send(Err(error));
            }
        })
        .map_err(|error| format!("无法访问应用窗口：{error}"))?;

    tauri::async_runtime::spawn_blocking(move || {
        receiver
            .recv_timeout(Duration::from_secs(60))
            .map_err(|_| "PDF 导出超时，请重试。".to_string())?
    })
    .await
    .map_err(|error| format!("PDF 导出任务失败：{error}"))?
}

#[cfg(not(target_os = "windows"))]
#[tauri::command]
async fn export_pdf(_window: tauri::WebviewWindow, _path: String) -> Result<(), String> {
    Err("PDF 直接导出仅支持 Windows 桌面版。".to_string())
}

#[tauri::command]
fn startup_files() -> Vec<String> {
    std::env::args()
        .skip(1)
        .filter(|argument| !argument.starts_with('-'))
        .filter(|argument| is_supported_text_path(Path::new(argument)))
        .collect()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            let paths: Vec<String> = argv
                .into_iter()
                .filter(|argument| !argument.starts_with('-'))
                .filter(|argument| is_supported_text_path(Path::new(argument)))
                .collect();
            if !paths.is_empty() {
                let _ = app.emit("markdown-toolbox://open-files", paths);
            }
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            export_pdf,
            startup_files,
            read_document_text,
            write_document_text
        ])
        .run(tauri::generate_context!())
        .expect("error while running Markdown工具箱");
}
