use crate::models::session::DiscordStatus;

#[cfg(target_os = "windows")]
const DISCORD_PROCESS_NAMES: &[&str] = &[
    "discord.exe",
    "discordptb.exe",
    "discordcanary.exe",
    "discorddevelopment.exe",
];

pub fn check_discord_running() -> DiscordStatus {
    #[cfg(target_os = "windows")]
    {
        if let Some(name) = find_discord_process_windows() {
            return DiscordStatus {
                running: true,
                process_name: Some(name),
            };
        }
        DiscordStatus {
            running: false,
            process_name: None,
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        DiscordStatus {
            running: false,
            process_name: None,
        }
    }
}

#[cfg(target_os = "windows")]
fn find_discord_process_windows() -> Option<String> {
    use windows::Win32::Foundation::{CloseHandle, HANDLE};
    use windows::Win32::System::Diagnostics::ToolHelp::{
        CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W,
        TH32CS_SNAPPROCESS,
    };

    struct SnapshotGuard(HANDLE);
    impl Drop for SnapshotGuard {
        fn drop(&mut self) {
            unsafe {
                let _ = CloseHandle(self.0);
            }
        }
    }

    let snapshot = unsafe { CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) }.ok()?;
    if snapshot.is_invalid() {
        return None;
    }
    let _guard = SnapshotGuard(snapshot);

    let mut entry = PROCESSENTRY32W {
        dwSize: std::mem::size_of::<PROCESSENTRY32W>() as u32,
        ..Default::default()
    };

    if unsafe { Process32FirstW(snapshot, &mut entry) }.is_err() {
        return None;
    }

    loop {
        let len = entry
            .szExeFile
            .iter()
            .position(|&c| c == 0)
            .unwrap_or(entry.szExeFile.len());
        let slice = &entry.szExeFile[..len];

        // Zero-allocation ASCII case-insensitive check before allocating String
        if DISCORD_PROCESS_NAMES
            .iter()
            .any(|target| matches_ascii_ignore_case_utf16(slice, target))
        {
            return Some(String::from_utf16_lossy(slice));
        }

        if unsafe { Process32NextW(snapshot, &mut entry) }.is_err() {
            break;
        }
    }

    None
}

#[cfg(target_os = "windows")]
fn matches_ascii_ignore_case_utf16(utf16: &[u16], ascii_lower: &str) -> bool {
    let bytes = ascii_lower.as_bytes();
    if utf16.len() != bytes.len() {
        return false;
    }
    utf16.iter().zip(bytes.iter()).all(|(&w, &b)| {
        w <= 0x7f && (w as u8).to_ascii_lowercase() == b
    })
}
