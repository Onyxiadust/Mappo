//! The Rust port of `rox/migration/household-vacancy.js`.
//!
//! The recorded, stateless adapter deliberately parses the lot every time.
//! The offline editor can reuse that exact prepared geometry across items.

#![forbid(unsafe_code)]

/// Port of `householdVacancy` (`rox/migration/household-vacancy.js:10`).
pub fn household_vacancy(lot: Vec<f64>, width: f64, radius: f64) -> Result<Vec<f64>, String> {
    if !width.is_finite() || !radius.is_finite() || width < 0.0 || radius < 0.0 {
        return Err("RangeError: invalid household dimensions".to_owned());
    }
    let invalid = |_| "RangeError: invalid household lot".to_owned();
    let prepared = rox_geometry::prepare(&lot).map_err(invalid)?;
    let mut flags = vec![0; prepared.capacity()];
    let count = prepared.batch(width, radius, &mut flags).map_err(invalid)?;
    Ok(flags[..count].iter().copied().map(f64::from).collect())
}
