//! Read the local, pinned test data emitted by replay.mjs. This binary is
//! never included in the editor or its WebAssembly module.
use rox_geometry::prepare;
use std::io::{self, Read};

struct Input<'a>(&'a [u8]);
impl<'a> Input<'a> {
    fn bytes(&mut self, n: usize) -> &'a [u8] {
        let (head, tail) = self.0.split_at(n);
        self.0 = tail;
        head
    }
    fn size(&mut self) -> usize {
        u32::from_le_bytes(self.bytes(4).try_into().unwrap()) as usize
    }
    fn number(&mut self) -> f64 {
        f64::from_le_bytes(self.bytes(8).try_into().unwrap())
    }
}

fn main() {
    let mut stream = Vec::new();
    io::stdin()
        .read_to_end(&mut stream)
        .expect("test fixture on stdin");
    let mut input = Input(&stream);
    assert_eq!(input.bytes(8), b"ROXGEO01");
    let count = input.size();
    let mut batches = 0;
    let mut points = 0;
    let mut passed = 0;
    let mut direct = 0;
    for i in 0..count {
        let n = input.size();
        let data = (0..n).map(|_| input.number()).collect::<Vec<_>>();
        let lot = prepare(&data).unwrap_or_else(|e| panic!("lot {i}: {e}"));
        let mut flags = vec![0; lot.capacity()];
        let mut xy = vec![0.0; lot.capacity() * 2];
        for j in 0..input.size() {
            let width = input.number();
            let radius = input.number();
            let expected = input.size();
            flags.fill(255);
            xy.fill(f64::NAN);
            let used = lot.batch(width, radius, &mut flags).unwrap();
            assert_eq!(used, expected, "flag count lot {i}, trial {j}");
            assert_eq!(
                lot.positions(width, radius, &mut xy).unwrap(),
                expected,
                "coordinate count lot {i}, trial {j}"
            );
            assert!(flags[used..].iter().all(|f| *f == 255));
            assert!(xy[used * 2..].iter().all(|v| v.is_nan()));
            for (k, value) in xy[..2 * used].iter().enumerate() {
                let given = input.number();
                assert_eq!(
                    value.to_bits(),
                    given.to_bits(),
                    "coordinate lot {i}, trial {j}, component {k}: {value} vs {given}"
                );
            }
            for (k, &value) in input.bytes(used).iter().enumerate() {
                assert_eq!(flags[k], value, "flag lot {i}, trial {j}, point {k}");
                assert_eq!(
                    u8::from(lot.query(xy[2 * k], xy[2 * k + 1], radius)),
                    value,
                    "scalar lot {i}, trial {j}, point {k}"
                );
                passed += usize::from(value);
            }
            batches += 1;
            points += used;
        }
        for k in 0..input.size() {
            let x = input.number();
            let y = input.number();
            let r = input.number();
            let expected = input.bytes(1)[0];
            assert_eq!(
                u8::from(lot.query(x, y, r)),
                expected,
                "direct lot {i}, point {k}, x {x}, y {y}, r {r}"
            );
            direct += 1;
        }
    }
    assert!(input.0.is_empty(), "unexpected trailing input");
    assert!(count > 0 && points > 0, "empty replay");
    println!(
        r#"{{"lots":{count},"batches":{batches},"points":{points},"clear":{passed},"direct":{direct},"mismatches":0}}"#
    );
}
