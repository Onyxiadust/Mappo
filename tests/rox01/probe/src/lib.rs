use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn sum_pair(a: i32, b: i32) -> i32 {
    a.wrapping_add(b)
}
