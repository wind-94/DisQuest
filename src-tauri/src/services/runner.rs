use std::collections::HashMap;
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::process::{Child, Command};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

use crate::models::session::RunningProcessInfo;
use crate::services::rpc::DiscordRpcConnection;

const DUMMY_RUNNER_BYTES: &[u8] = include_bytes!("../../assets/runner-win.exe");

struct ActiveChild {
    child: Child,
    exe_path: PathBuf,
    game_dir: PathBuf,
    rpc: Arc<Mutex<Option<DiscordRpcConnection>>>,
    cancelled: Arc<AtomicBool>,
}

impl ActiveChild {
    fn shutdown(&mut self, clean_files: bool) {
        self.cancelled.store(true, Ordering::Release);
        if let Ok(mut slot) = self.rpc.lock() {
            if let Some(conn) = slot.take() {
                conn.close();
            }
        }
        let _ = self.child.kill();
        let _ = self.child.wait();
        if clean_files {
            let _ = fs::remove_dir_all(&self.game_dir);
        }
    }
}

pub struct RunnerService {
    games_dir: PathBuf,
    base_runner: PathBuf,
    active: Mutex<HashMap<String, ActiveChild>>,
    #[cfg(target_os = "windows")]
    job: Option<WinJobObject>,
}

impl RunnerService {
    pub fn new(games_dir: PathBuf, base_runner: PathBuf) -> Self {
        let _ = ensure_base_runner_exact(&base_runner);
        // Clean any leftover temp game folders from a previous crash/force-close
        if games_dir.exists() {
            let _ = fs::remove_dir_all(&games_dir);
            let _ = fs::create_dir_all(&games_dir);
        }
        Self {
            games_dir,
            base_runner,
            active: Mutex::new(HashMap::new()),
            #[cfg(target_os = "windows")]
            job: WinJobObject::create(),
        }
    }

    pub fn start_game(
        &self,
        game_id: &str,
        rel_exe: &str,
        enable_rpc: bool,
    ) -> Result<RunningProcessInfo, String> {
        {
            let mut guard = self
                .active
                .lock()
                .map_err(|_| "Runner state lock poisoned".to_string())?;
            guard.retain(|_, entry| matches!(entry.child.try_wait(), Ok(None)));

            if let Some(existing) = guard.get(game_id) {
                return Ok(RunningProcessInfo {
                    game_id: game_id.to_string(),
                    pid: existing.child.id(),
                    exe_path: existing.exe_path.to_string_lossy().into_owned(),
                });
            }
        }

        let safe_id = sanitize_segment(game_id);
        let safe_rel = sanitize_relative_exe(rel_exe)?;
        let game_dir = self.games_dir.join(&safe_id);
        let target_exe = game_dir.join(&safe_rel);

        if let Some(parent) = target_exe.parent() {
            fs::create_dir_all(parent)
                .map_err(|err| format!("Failed to create runner folder: {err}"))?;
        }

        materialize_runner(&self.base_runner, &target_exe)?;

        let mut cmd = Command::new(&target_exe);
        if let Some(parent) = target_exe.parent() {
            cmd.current_dir(parent);
        }

        let child = cmd
            .spawn()
            .map_err(|err| format!("Failed to launch dummy process: {err}"))?;
        let pid = child.id();

        #[cfg(target_os = "windows")]
        if let Some(job) = &self.job {
            job.assign(&child);
        }

        let rpc_slot = Arc::new(Mutex::new(None));
        let cancelled = Arc::new(AtomicBool::new(false));
        let mut active_entry = ActiveChild {
            child,
            exe_path: target_exe.clone(),
            game_dir,
            rpc: Arc::clone(&rpc_slot),
            cancelled: Arc::clone(&cancelled),
        };

        // Re-check under lock in case two concurrent calls raced for the same game_id
        {
            let mut guard = self
                .active
                .lock()
                .map_err(|_| "Runner state lock poisoned".to_string())?;

            if let Some(existing) = guard.get(game_id) {
                active_entry.shutdown(false);
                return Ok(RunningProcessInfo {
                    game_id: game_id.to_string(),
                    pid: existing.child.id(),
                    exe_path: existing.exe_path.to_string_lossy().into_owned(),
                });
            }

            guard.insert(game_id.to_string(), active_entry);
        }

        if enable_rpc {
            let client_id = game_id.to_string();
            std::thread::spawn(move || {
                if cancelled.load(Ordering::Acquire) {
                    return;
                }
                if let Some(conn) = DiscordRpcConnection::connect(&client_id, pid) {
                    if let Ok(mut slot) = rpc_slot.lock() {
                        if cancelled.load(Ordering::Acquire) {
                            conn.close();
                        } else {
                            *slot = Some(conn);
                        }
                    } else {
                        conn.close();
                    }
                }
            });
        }

        Ok(RunningProcessInfo {
            game_id: game_id.to_string(),
            pid,
            exe_path: target_exe.to_string_lossy().into_owned(),
        })
    }

    pub fn stop_game(&self, game_id: &str, clean_files: bool) -> Result<(), String> {
        let removed = {
            let mut guard = self
                .active
                .lock()
                .map_err(|_| "Runner state lock poisoned".to_string())?;
            guard.remove(game_id)
        };

        if let Some(mut entry) = removed {
            entry.shutdown(clean_files);
        } else if clean_files {
            let game_dir = self.games_dir.join(sanitize_segment(game_id));
            if game_dir.exists() {
                let _ = fs::remove_dir_all(game_dir);
            }
        }

        Ok(())
    }

    pub fn stop_all(&self, clean_files: bool) -> Result<(), String> {
        let entries: Vec<ActiveChild> = {
            let mut guard = self
                .active
                .lock()
                .map_err(|_| "Runner state lock poisoned".to_string())?;
            guard.drain().map(|(_, v)| v).collect()
        };

        for mut entry in entries {
            entry.shutdown(clean_files);
        }

        if clean_files && self.games_dir.exists() {
            let _ = fs::remove_dir_all(&self.games_dir);
            let _ = fs::create_dir_all(&self.games_dir);
        }

        Ok(())
    }

    pub fn list_active(&self) -> Vec<RunningProcessInfo> {
        let Ok(mut guard) = self.active.lock() else {
            return Vec::new();
        };

        guard.retain(|_, entry| matches!(entry.child.try_wait(), Ok(None)));

        guard
            .iter()
            .map(|(game_id, entry)| RunningProcessInfo {
                game_id: game_id.clone(),
                pid: entry.child.id(),
                exe_path: entry.exe_path.to_string_lossy().into_owned(),
            })
            .collect()
    }
}

fn ensure_base_runner_exact(base_runner: &Path) -> Result<(), String> {
    if matches!(fs::read(base_runner), Ok(bytes) if bytes == DUMMY_RUNNER_BYTES) {
        return Ok(());
    }

    if let Some(parent) = base_runner.parent() {
        fs::create_dir_all(parent)
            .map_err(|err| format!("Failed to create data dir: {err}"))?;
    }

    fs::write(base_runner, DUMMY_RUNNER_BYTES)
        .map_err(|err| format!("Failed to write base runner: {err}"))
}

fn ensure_base_runner_size(base_runner: &Path) -> Result<(), String> {
    if matches!(fs::metadata(base_runner), Ok(meta) if meta.len() == DUMMY_RUNNER_BYTES.len() as u64)
    {
        return Ok(());
    }
    ensure_base_runner_exact(base_runner)
}

fn materialize_runner(base_runner: &Path, target_exe: &Path) -> Result<(), String> {
    let already_valid = match fs::metadata(target_exe) {
        Ok(meta) => meta.len() == DUMMY_RUNNER_BYTES.len() as u64,
        Err(_) => false,
    };
    if already_valid {
        return Ok(());
    }

    ensure_base_runner_size(base_runner)?;

    if target_exe.exists() {
        let _ = fs::remove_file(target_exe);
    }

    // Hard link is instant (<0.1ms) and avoids fresh-file AV scans
    if fs::hard_link(base_runner, target_exe).is_ok() {
        return Ok(());
    }

    fs::write(target_exe, DUMMY_RUNNER_BYTES)
        .map_err(|err| format!("Failed to write dummy executable: {err}"))
}

fn sanitize_segment(raw: &str) -> String {
    let cleaned: String = raw
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect();
    if cleaned.is_empty() {
        "game".to_string()
    } else {
        cleaned
    }
}

fn sanitize_relative_exe(raw: &str) -> Result<PathBuf, String> {
    let normalized = raw.trim().replace('\\', "/");
    if normalized.is_empty() {
        return Err("Executable name cannot be empty".to_string());
    }

    let mut clean = PathBuf::new();
    for component in Path::new(&normalized).components() {
        match component {
            Component::Normal(part) => clean.push(part),
            Component::CurDir => {}
            _ => return Err("Invalid relative executable path".to_string()),
        }
    }

    if clean.as_os_str().is_empty() {
        return Err("Invalid executable path".to_string());
    }

    if clean.extension().is_none() {
        clean.set_extension("exe");
    }

    Ok(clean)
}

#[cfg(target_os = "windows")]
struct WinJobObject(windows::Win32::Foundation::HANDLE);

#[cfg(target_os = "windows")]
unsafe impl Send for WinJobObject {}
#[cfg(target_os = "windows")]
unsafe impl Sync for WinJobObject {}

#[cfg(target_os = "windows")]
impl WinJobObject {
    fn create() -> Option<Self> {
        use windows::Win32::System::JobObjects::{
            CreateJobObjectW, JobObjectExtendedLimitInformation, SetInformationJobObject,
            JOBOBJECT_EXTENDED_LIMIT_INFORMATION, JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
        };

        let handle = unsafe { CreateJobObjectW(None, None) }.ok()?;
        if handle.is_invalid() {
            return None;
        }

        let mut info = JOBOBJECT_EXTENDED_LIMIT_INFORMATION::default();
        info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;

        let ok = unsafe {
            SetInformationJobObject(
                handle,
                JobObjectExtendedLimitInformation,
                &info as *const _ as *const core::ffi::c_void,
                std::mem::size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32,
            )
        };

        if ok.is_err() {
            unsafe {
                let _ = windows::Win32::Foundation::CloseHandle(handle);
            }
            return None;
        }

        Some(Self(handle))
    }

    fn assign(&self, child: &Child) {
        use std::os::windows::io::AsRawHandle;
        use windows::Win32::Foundation::HANDLE;
        use windows::Win32::System::JobObjects::AssignProcessToJobObject;

        let child_handle = HANDLE(child.as_raw_handle());
        unsafe {
            let _ = AssignProcessToJobObject(self.0, child_handle);
        }
    }
}

#[cfg(target_os = "windows")]
impl Drop for WinJobObject {
    fn drop(&mut self) {
        unsafe {
            let _ = windows::Win32::Foundation::CloseHandle(self.0);
        }
    }
}
