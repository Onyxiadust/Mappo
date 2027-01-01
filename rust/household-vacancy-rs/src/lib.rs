//! Local binding for the Rust Anything recording. The original returns an
//! ordinary number[], but wasm-bindgen maps Vec<f64> to Float64Array. Return
//! the former at this boundary so callers recover the exact JavaScript type.

use wasm_bindgen::prelude::*;

pub mod port;
pub mod utf16;

#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(js_namespace = Array, js_name = from)]
    fn to_array(items: &[f64]) -> JsValue;
}

#[wasm_bindgen(js_name = "householdVacancy")]
pub fn household_vacancy(lot: Vec<f64>, width: f64, radius: f64) -> Result<JsValue, JsError> {
    let flags = port::household_vacancy(lot, width, radius).map_err(|e| JsError::new(&e))?;
    Ok(to_array(&flags))
}
