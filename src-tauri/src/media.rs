//! Photos (wardrobe items, moments, avatar) kept as separate files in the app data `media`
//! folder, so the JSON data file stays small. The frontend compresses images before sending them.
//!
//! File names are generated here and validated on every access: a name is only ever a plain
//! file name inside the media folder, never a path, so the UI cannot reach other files.

use crate::store::{millis, write_synced};
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};

/// Compressed photos are far smaller; this only stops a runaway write.
const MAX_BYTES: usize = 12 * 1024 * 1024;
const EXTENSIONS: &[&str] = &["jpg", "png", "webp"];

static COUNTER: AtomicU32 = AtomicU32::new(0);

pub struct MediaFiles {
    dir: PathBuf,
}

impl MediaFiles {
    pub fn new(dir: PathBuf) -> Self {
        Self { dir }
    }

    fn path_of(&self, name: &str) -> Result<PathBuf, String> {
        if !valid_name(name) {
            return Err("The photo name is not valid.".to_string());
        }
        Ok(self.dir.join(name))
    }

    /// Saves base64 image data and returns the new file name.
    pub fn write(&self, data: &str, ext: &str) -> Result<String, String> {
        if !EXTENSIONS.contains(&ext) {
            return Err("Unsupported image format.".to_string());
        }
        let bytes = STANDARD
            .decode(data)
            .map_err(|_| "The image data is not valid.".to_string())?;
        if bytes.is_empty() || bytes.len() > MAX_BYTES {
            return Err("The image is too large.".to_string());
        }
        fs::create_dir_all(&self.dir).map_err(|e| e.to_string())?;
        let n = COUNTER.fetch_add(1, Ordering::Relaxed);
        let name = format!("{}-{n}.{ext}", millis()?);
        write_synced(&self.dir.join(&name), &bytes)?;
        Ok(name)
    }

    /// Returns the file as base64, or `None` when it no longer exists.
    pub fn read(&self, name: &str) -> Result<Option<String>, String> {
        match fs::read(self.path_of(name)?) {
            Ok(bytes) => Ok(Some(STANDARD.encode(bytes))),
            Err(e) if e.kind() == ErrorKind::NotFound => Ok(None),
            Err(e) => Err(format!("Could not read the photo: {e}")),
        }
    }

    pub fn delete(&self, name: &str) -> Result<(), String> {
        match fs::remove_file(self.path_of(name)?) {
            Ok(()) => Ok(()),
            Err(e) if e.kind() == ErrorKind::NotFound => Ok(()),
            Err(e) => Err(format!("Could not delete the photo: {e}")),
        }
    }

    /// Deletes photos that no saved item refers to any more. Returns how many were removed.
    pub fn prune(&self, keep: &[String]) -> Result<usize, String> {
        let entries = match fs::read_dir(&self.dir) {
            Ok(entries) => entries,
            Err(e) if e.kind() == ErrorKind::NotFound => return Ok(0),
            Err(e) => return Err(e.to_string()),
        };
        let mut removed = 0;
        for entry in entries.flatten() {
            let name = entry.file_name().to_string_lossy().into_owned();
            if valid_name(&name) && !keep.contains(&name) && fs::remove_file(entry.path()).is_ok() {
                removed += 1;
            }
        }
        Ok(removed)
    }
}

/// `<digits>-<digits>.<ext>` with a known extension: exactly what `write` produces.
fn valid_name(name: &str) -> bool {
    let path = Path::new(name);
    if path.components().count() != 1 || name.len() > 64 {
        return false;
    }
    let Some((stem, ext)) = name.rsplit_once('.') else {
        return false;
    };
    EXTENSIONS.contains(&ext)
        && !stem.is_empty()
        && stem.chars().all(|c| c.is_ascii_digit() || c == '-')
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(name: &str) -> PathBuf {
        std::env::temp_dir().join(format!("luvie-media-test-{name}-{}", millis().unwrap()))
    }

    #[test]
    fn writes_reads_and_deletes_a_photo() {
        let media = MediaFiles::new(temp_dir("rw"));
        let data = STANDARD.encode([1u8, 2, 3]);
        let name = media.write(&data, "jpg").unwrap();
        assert_eq!(media.read(&name).unwrap(), Some(data));
        media.delete(&name).unwrap();
        assert_eq!(media.read(&name).unwrap(), None);
    }

    #[test]
    fn rejects_paths_and_unknown_formats() {
        let media = MediaFiles::new(temp_dir("reject"));
        assert!(media.read("../luvie-data.json").is_err());
        assert!(media.read(r"C:\Windows\win.ini").is_err());
        assert!(media.read("abc.jpg").is_err());
        assert!(media.write(&STANDARD.encode([1u8]), "exe").is_err());
    }

    #[test]
    fn prune_keeps_referenced_photos() {
        let media = MediaFiles::new(temp_dir("prune"));
        let data = STANDARD.encode([7u8]);
        let keep = media.write(&data, "png").unwrap();
        let drop = media.write(&data, "png").unwrap();
        assert_eq!(media.prune(&[keep.clone()]).unwrap(), 1);
        assert!(media.read(&keep).unwrap().is_some());
        assert!(media.read(&drop).unwrap().is_none());
    }
}
