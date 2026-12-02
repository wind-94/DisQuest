use std::fs::{File, OpenOptions};
use std::io::{Read, Write};
use std::time::{SystemTime, UNIX_EPOCH};

use serde_json::json;

const OP_HANDSHAKE: u32 = 0;
const OP_FRAME: u32 = 1;
const OP_CLOSE: u32 = 2;

pub struct DiscordRpcConnection {
    pipe: File,
}

impl DiscordRpcConnection {
    pub fn connect(client_id: &str, pid: u32) -> Option<Self> {
        if client_id.is_empty() || !client_id.bytes().all(|b| b.is_ascii_digit()) {
            return None;
        }

        let mut pipe = open_discord_pipe()?;

        let handshake = json!({
            "v": 1,
            "client_id": client_id,
        });
        if write_frame(&mut pipe, OP_HANDSHAKE, &handshake.to_string()).is_err() {
            return None;
        }

        // Read handshake ACK so the pipe stays healthy
        if read_frame(&mut pipe).is_err() {
            return None;
        }

        let start_ts = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);

        let activity_cmd = json!({
            "cmd": "SET_ACTIVITY",
            "args": {
                "pid": pid,
                "activity": {
                    "timestamps": {
                        "start": start_ts
                    }
                }
            },
            "nonce": format!("{pid}-{start_ts}")
        });

        if write_frame(&mut pipe, OP_FRAME, &activity_cmd.to_string()).is_err() {
            return None;
        }

        let _ = read_frame(&mut pipe);

        Some(Self { pipe })
    }

    pub fn close(mut self) {
        let _ = write_frame(&mut self.pipe, OP_CLOSE, "{}");
        let _ = self.pipe.flush();
    }
}

#[cfg(target_os = "windows")]
fn open_discord_pipe() -> Option<File> {
    for index in 0..10 {
        let path = format!(r"\\.\pipe\discord-ipc-{index}");
        if let Ok(file) = OpenOptions::new().read(true).write(true).open(&path) {
            return Some(file);
        }
    }
    None
}

#[cfg(not(target_os = "windows"))]
fn open_discord_pipe() -> Option<File> {
    None
}

fn write_frame(pipe: &mut File, opcode: u32, payload: &str) -> std::io::Result<()> {
    let bytes = payload.as_bytes();
    let len = bytes.len() as u32;
    let mut header = [0u8; 8];
    header[..4].copy_from_slice(&opcode.to_le_bytes());
    header[4..8].copy_from_slice(&len.to_le_bytes());
    pipe.write_all(&header)?;
    pipe.write_all(bytes)?;
    pipe.flush()
}

fn read_frame(pipe: &mut File) -> std::io::Result<Vec<u8>> {
    let mut header = [0u8; 8];
    pipe.read_exact(&mut header)?;
    let len = u32::from_le_bytes([header[4], header[5], header[6], header[7]]) as usize;
    if len > 1024 * 1024 {
        return Err(std::io::Error::new(
            std::io::ErrorKind::InvalidData,
            "IPC frame too large",
        ));
    }
    let mut buf = vec![0u8; len];
    pipe.read_exact(&mut buf)?;
    Ok(buf)
}
