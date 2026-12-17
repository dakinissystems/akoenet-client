use tauri::{Emitter, Manager};

/// Executable names only (e.g. `cs2.exe`) — no paths, PIDs, or memory stats.
#[tauri::command]
fn get_running_processes() -> Result<Vec<String>, String> {
  #[cfg(windows)]
  {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    let output = std::process::Command::new("tasklist")
      .args(["/FO", "CSV", "/NH"])
      .creation_flags(CREATE_NO_WINDOW)
      .output()
      .map_err(|e| format!("tasklist failed to start: {e}"))?;
    if !output.status.success() {
      return Err(format!(
        "tasklist exited with status {}",
        output.status.code().unwrap_or(-1)
      ));
    }
    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut names: Vec<String> = stdout
      .lines()
      .filter_map(first_csv_field)
      .filter(|name| !name.is_empty())
      .collect();
    names.sort_unstable_by_key(|s| s.to_ascii_lowercase());
    names.dedup_by(|a, b| a.eq_ignore_ascii_case(b));
    return Ok(names);
  }

  #[cfg(any(target_os = "macos", target_os = "linux"))]
  {
    let output = std::process::Command::new("ps")
      .args(if cfg!(target_os = "macos") {
        ["-axo", "comm="]
      } else {
        ["-eo", "comm="]
      })
      .output()
      .map_err(|e| format!("ps failed to start: {e}"))?;
    if !output.status.success() {
      return Err(format!(
        "ps exited with status {}",
        output.status.code().unwrap_or(-1)
      ));
    }
    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut names: Vec<String> = stdout
      .lines()
      .map(|line| {
        let t = line.trim();
        // Keep basename only (macOS often prints full paths).
        std::path::Path::new(t)
          .file_name()
          .and_then(|s| s.to_str())
          .unwrap_or(t)
          .to_string()
      })
      .filter(|name| !name.is_empty())
      .collect();
    names.sort_unstable_by_key(|s| s.to_ascii_lowercase());
    names.dedup_by(|a, b| a.eq_ignore_ascii_case(b));
    return Ok(names);
  }

  #[cfg(not(any(windows, target_os = "macos", target_os = "linux")))]
  {
    Ok(Vec::new())
  }
}

#[cfg(windows)]
fn first_csv_field(line: &str) -> Option<String> {
  let line = line.trim();
  if line.is_empty() {
    return None;
  }
  if let Some(rest) = line.strip_prefix('"') {
    let end = rest.find('"')?;
    return Some(rest[..end].to_string());
  }
  Some(line.split(',').next()?.trim().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let mut builder = tauri::Builder::default();

  #[cfg(desktop)]
  {
    builder = builder.plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
      if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
      }
      let urls: Vec<String> = argv
        .iter()
        .filter(|arg| arg.starts_with("akoenet://"))
        .cloned()
        .collect();
      if !urls.is_empty() {
        let _ = app.emit("deep-link://new-url", urls);
      }
    }));
  }

  builder
    .plugin(tauri_plugin_deep_link::init())
    .plugin(tauri_plugin_process::init())
    .plugin(tauri_plugin_notification::init())
    .plugin(tauri_plugin_updater::Builder::new().build())
    .plugin(tauri_plugin_opener::init())
    .invoke_handler(tauri::generate_handler![get_running_processes])
    .setup(|app| {
      #[cfg(any(windows, target_os = "linux"))]
      {
        use tauri_plugin_deep_link::DeepLinkExt;
        let _ = app.deep_link().register_all();
      }
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
