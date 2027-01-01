//! A single synchronous pass owns the lot and its flag buffer in each worker.
//! The caller fills an aligned Vec<f64> via the exported linear memory. No
//! JavaScript pointers are ever dereferenced by Rust.
#![deny(unsafe_op_in_unsafe_fn)]

use rox_geometry::{prepare, Lot};
use std::cell::{Cell, RefCell};

#[derive(Default)]
struct Runtime {
    input: Vec<f64>,
    output: Vec<u8>,
    lot: Option<Lot>,
}

thread_local! {
    static STATE: RefCell<Runtime> = RefCell::new(Runtime::default());
    // A browser debugger may read diagnostics while the worker is paused
    // in a batch. Observers must never borrow the active geometry or flags.
    static PREPARED: Cell<u32> = const { Cell::new(0) };
    static BATCHES: Cell<u32> = const { Cell::new(0) };
}

#[no_mangle]
pub extern "C" fn rox_abi() -> u32 {
    1
}

#[no_mangle]
pub extern "C" fn rox_reserve(len: usize) -> *mut f64 {
    STATE.with_borrow_mut(|s| {
        s.lot = None;
        s.output.clear();
        s.input.clear();
        if s.input.try_reserve(len).is_err() {
            return std::ptr::null_mut();
        }
        s.input.resize(len, 0.0);
        s.input.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn rox_prepare() -> u32 {
    STATE.with_borrow_mut(|s| {
        s.lot = None;
        s.output.clear();
        match prepare(&s.input) {
            Err(err) => err.code(),
            Ok(lot) => {
                if s.output.try_reserve(lot.capacity()).is_err() {
                    return 21;
                }
                s.output.resize(lot.capacity(), 0);
                s.lot = Some(lot);
                PREPARED.set(PREPARED.get().wrapping_add(1));
                0
            }
        }
    })
}

#[no_mangle]
pub extern "C" fn rox_flags() -> *const u8 {
    STATE.with_borrow(|s| s.output.as_ptr())
}

#[no_mangle]
pub extern "C" fn rox_capacity() -> usize {
    STATE.with_borrow(|s| s.output.len())
}

#[no_mangle]
pub extern "C" fn rox_batch(width: f64, radius: f64) -> i32 {
    STATE.with_borrow_mut(|s| {
        let Some(lot) = &s.lot else {
            return -22;
        };
        match lot.batch(width, radius, &mut s.output) {
            Ok(n) => {
                BATCHES.set(BATCHES.get().wrapping_add(1));
                n as i32
            }
            Err(e) => -(e.code() as i32),
        }
    })
}

#[no_mangle]
pub extern "C" fn rox_prepared() -> u32 {
    PREPARED.get()
}

#[no_mangle]
pub extern "C" fn rox_batches() -> u32 {
    BATCHES.get()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn paused_batch_can_be_observed_without_reentering_lot_state() {
        let before = (rox_prepared(), rox_batches());
        STATE.with_borrow_mut(|_| {
            assert_eq!((rox_prepared(), rox_batches()), before);
        });
    }

    #[test]
    fn invalid_lot_cannot_reuse_previous_batch() {
        let square = [
            1., 0., 0., 1., 0., 10., 0., 1., 4., 0., 0., 10., 0., 10., 10., 0., 10.,
        ];
        assert_eq!(rox_abi(), 1);
        assert!(!rox_reserve(square.len()).is_null());
        STATE.with_borrow_mut(|s| s.input.copy_from_slice(&square));
        assert_eq!(rox_prepare(), 0);
        assert_eq!(rox_capacity(), 15);
        assert_eq!(rox_batch(0.5, 0.12), 15);
        assert_eq!(rox_batch(f64::NAN, 0.12), -19);
        assert_eq!(rox_prepared(), 1);
        assert_eq!(rox_batches(), 1);
        assert!(!rox_reserve(0).is_null());
        assert_eq!(rox_batch(0.5, 0.12), -22);
        assert_ne!(rox_prepare(), 0);
        assert_eq!(rox_capacity(), 0);
        assert_eq!(rox_batch(0.5, 0.12), -22);
        assert_eq!(rox_batches(), 1);
    }
}
