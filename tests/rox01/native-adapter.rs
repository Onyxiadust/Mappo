//! Replay the actual stateless Rust Anything port with run-time input data.
//! No generated arrays go into the compiler. Times include cloning each input
//! to meet the public Vec contract. This executable is only a test driver.
#![forbid(unsafe_code)]
#[path = "../../rust/household-vacancy-rs/src/port.rs"]
mod port;

use std::hint::black_box;
use std::io::{self, Read};
use std::time::Instant;

struct Case {
    lot: Vec<f64>,
    width: f64,
    radius: f64,
    expected: Result<Vec<f64>, String>,
}

impl Case {
    fn run(&self) -> Result<Vec<f64>, String> {
        port::household_vacancy(self.lot.clone(), self.width, self.radius)
    }
}

fn read<const N: usize>(input: &mut &[u8]) -> [u8; N] {
    let mut value = [0; N];
    input.read_exact(&mut value).expect("incomplete input");
    value
}

fn main() -> io::Result<()> {
    let mut buffer = Vec::new();
    io::stdin().take(32 << 20).read_to_end(&mut buffer)?;
    let mut src = buffer.as_slice();
    assert_eq!(read::<4>(&mut src), *b"ROX1");
    let count = u32::from_le_bytes(read(&mut src)) as usize;
    assert_eq!(count, 7884);
    let mut cases = Vec::with_capacity(count);
    let mut flags = 0;
    let mut rejected = 0;
    for _ in 0..count {
        let len = u32::from_le_bytes(read(&mut src)) as usize;
        assert!(len <= src.len() / 8);
        let width = f64::from_le_bytes(read(&mut src));
        let radius = f64::from_le_bytes(read(&mut src));
        let lot = (0..len)
            .map(|_| f64::from_le_bytes(read(&mut src)))
            .collect();
        let tag = i32::from_le_bytes(read(&mut src));
        let expected = match tag {
            -1 => Err("RangeError: invalid household dimensions".to_owned()),
            -2 => Err("RangeError: invalid household lot".to_owned()),
            n if n >= 0 && n as usize <= src.len() => {
                flags += n;
                Ok((0..n).map(|_| f64::from(read::<1>(&mut src)[0])).collect())
            }
            _ => panic!("invalid result tag"),
        };
        rejected += usize::from(expected.is_err());
        cases.push(Case {
            lot,
            width,
            radius,
            expected,
        });
    }
    assert!(src.is_empty());
    for (i, c) in cases.iter().enumerate() {
        if c.run() != c.expected {
            eprintln!("Unexpected answer at recording row {}", i + 1);
            std::process::exit(2);
        }
    }
    let pass = || {
        for case in &cases {
            drop(black_box(black_box(case).run()));
        }
    };
    for _ in 0..4 {
        pass();
    }
    let mut nanos = Vec::new();
    for _ in 0..20 {
        let t = Instant::now();
        pass();
        nanos.push(t.elapsed().as_nanos());
    }
    println!(
        r#"{{"count":{count},"rejected":{rejected},"flags":{flags},"nanosPerSweep":{nanos:?}}}"#
    );
    Ok(())
}
