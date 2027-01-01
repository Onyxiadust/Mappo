use rox_geometry::{prepare, Error};

const SQUARE: [f64; 9] = [4., 0., 0., 16., 0., 16., 16., 0., 16.];
const HOLE: [f64; 9] = [4., 5., 5., 5., 11., 11., 11., 11., 5.];
const EDGE: [f64; 5] = [0., 0., 1., 0., 16.];

fn packet(edges: &[[f64; 5]], parcel: &[&[f64]], obstacles: &[&[f64]]) -> Vec<f64> {
    let mut packed = vec![edges.len() as f64];
    for edge in edges {
        packed.extend_from_slice(edge);
    }
    packed.extend([obstacles.len() as f64, parcel.len() as f64]);
    for ring in parcel {
        packed.extend_from_slice(ring);
    }
    for obs in obstacles {
        packed.extend_from_slice(obs);
    }
    packed
}

#[test]
fn closing_edge_and_exact_margin() {
    let lot = prepare(&packet(&[], &[&SQUARE], &[])).unwrap();
    assert_eq!(lot.capacity(), 0);
    assert_eq!(lot.batch(0., 0., &mut []), Ok(0));
    assert!(lot.query(8., 8., 0.));
    assert!(!lot.query(-1., 8., 0.));
    assert!(!lot.query(0., 8., 0.));
    assert!(!lot.query(1., 8., 0.82));
    assert!(!lot.query(1.0_f64.next_down(), 8., 0.82));
    assert!(lot.query(1.0_f64.next_up(), 8., 0.82));
    assert!(!lot.query(15., 8., 0.82));
    assert!(lot.query(15.0_f64.next_down(), 8., 0.82));
}

#[test]
fn parcel_holes_block_interior_and_tangency() {
    let lot = prepare(&packet(&[], &[&SQUARE, &HOLE], &[])).unwrap();
    assert!(!lot.query(8., 8., 0.));
    assert!(!lot.query(4., 8., 0.82));
    assert!(lot.query(4.0_f64.next_down(), 8., 0.82));
    assert!(lot.query(4., 4., 0.82));
    assert!(lot.query(2., 5., 0.));
}

#[test]
fn strict_line_bounds_and_zero_length_segment() {
    let path = [1., 3., 13., 7., 9., 0.625, 3., 4., 8., 4., 8., 12., 8.];
    let lot = prepare(&packet(&[], &[&SQUARE], &[&path])).unwrap();
    assert!(!lot.query(3., 8., 0.375));
    assert!(!lot.query(7., 9., 0.375));
    assert!(lot.query(7., 9.0_f64.next_up(), 0.375));
    assert!(lot.query(3., 7., 0.375));
    let lone = [1., 3., 13., 7., 9., 0.625, 1., 4., 8.];
    let isolated = prepare(&packet(&[], &[&SQUARE], &[&lone])).unwrap();
    assert!(isolated.query(4., 8., 0.375)); // open path with no segments
}

#[test]
fn obstacle_kind_and_hole_rules_are_distinct() {
    let mut building = vec![2., 4., 12., 4., 12., 1.];
    building.extend(HOLE);
    let mut rim = building.clone();
    rim[0] = 3.;
    let house = prepare(&packet(&[], &[&SQUARE], &[&building])).unwrap();
    let terrain = prepare(&packet(&[], &[&SQUARE], &[&rim])).unwrap();
    assert!(!house.query(8., 8., 0.));
    assert!(terrain.query(8., 8., 0.));
    assert!(!house.query(4., 8., 0.45));
    assert!(house.query(4., 8., 0.2));
    assert!(!terrain.query(4., 8., 0.2));
    assert!(terrain.query(4.0_f64.next_down(), 8., 0.2));
    // Terrain requires edge distance only, including every hole ring.
    rim[5] = 2.;
    rim.extend([4., 7., 7., 9., 7., 9., 9., 7., 9.]);
    let holes = prepare(&packet(&[], &[&SQUARE], &[&rim])).unwrap();
    assert!(!holes.query(8., 8., 0.2));
    assert!(holes.query(8., 8., 0.15));
}

#[test]
fn ray_crossing_far_x_and_repeated_vertex() {
    let dup = [6., 0., 0., 16., 0., 16., 0., 16., 16., 0., 16., 0., 0.];
    let lot = prepare(&packet(&[], &[&dup], &[])).unwrap();
    assert!(lot.query(2., 2., 0.));
    assert!(!lot.query(0., 0., 0.));
    assert!(!lot.query(16., 0., 0.));
    let valley = [
        8., 0., 0., 16., 0., 16., 16., 8.01, 16., 8.01, 2., 7.99, 2., 7.99, 16., 0., 16.,
    ];
    let parcel = prepare(&packet(&[], &[&valley], &[])).unwrap();
    assert!(!parcel.query(8., 9., 0.));
    assert!(parcel.query(4., 2., 0.)); // horizontal ray through both concave vertices
}

#[test]
fn emits_only_eligible_edges_and_preserves_query_order() {
    let short = [0., 0., 1., 0., 1.65_f64.next_down()];
    let first = [0., 0., 1., 0., 1.65];
    let lot = prepare(&packet(&[short, first, EDGE], &[&SQUARE], &[])).unwrap();
    assert_eq!(lot.capacity(), 45);
    let mut xy = [-1.0; 90];
    let mut flags = [0xff; 45];
    assert_eq!(lot.positions(1., 0., &mut xy), Ok(30));
    assert_eq!(lot.batch(1., 0., &mut flags[..30]), Ok(30));
    assert!((xy[0] - 0.825).abs() < 1e-15);
    assert_eq!([xy[1], xy[11], xy[21]], [0.36, 1.43, 2.8]);
    assert_eq!(xy[30], 8.);
    for i in 0..30 {
        assert_eq!(flags[i], u8::from(lot.query(xy[2 * i], xy[2 * i + 1], 0.)));
    }
    assert!(flags[30..].iter().all(|f| *f == 255));
    assert!(xy[60..].iter().all(|v| *v == -1.));
    assert_eq!(lot.batch(17., 0., &mut []), Ok(0));
    assert_eq!(lot.positions(17., 0., &mut []), Ok(0));
}

#[test]
fn dimensions_and_destination_are_checked_before_writing() {
    let lot = prepare(&packet(&[EDGE], &[&SQUARE], &[])).unwrap();
    let mut out = [46; 14];
    let mut xy = [47.; 29];
    for number in [-0.01, f64::INFINITY, f64::NEG_INFINITY, f64::NAN] {
        assert_eq!(lot.batch(number, 0., &mut out), Err(Error::Parameters));
        assert_eq!(lot.batch(1., number, &mut out), Err(Error::Parameters));
        assert!(!lot.query(3., 3., number));
    }
    assert!(!lot.query(f64::NAN, 0., 0.));
    assert!(!lot.query(0., f64::INFINITY, 0.));
    assert_eq!(lot.batch(1., 0., &mut out), Err(Error::Output));
    assert_eq!(lot.positions(1., 0., &mut xy), Err(Error::Output));
    assert_eq!(out, [46; 14]);
    assert_eq!(xy, [47.; 29]);
}

#[test]
fn reject_non_finite_and_every_truncated_prefix() {
    let path = [1., 3., 13., 7., 9., 0.625, 2., 4., 8., 12., 8.];
    let mut geom = vec![2., 4., 12., 4., 12., 1.];
    geom.extend(HOLE);
    let packed = packet(&[EDGE], &[&SQUARE, &HOLE], &[&path, &geom]);
    assert!(prepare(&packed).is_ok());
    for i in 0..packed.len() {
        assert_eq!(
            prepare(&packed[..i]).unwrap_err(),
            Error::Truncated,
            "prefix {i}"
        );
        for x in [f64::INFINITY, f64::NEG_INFINITY, f64::NAN] {
            let mut data = packed.clone();
            data[i] = x;
            assert_eq!(
                prepare(&data).unwrap_err(),
                Error::Scalar,
                "nonfinite value {i}"
            );
        }
    }
    let mut trailing = packed;
    trailing.push(1.);
    assert_eq!(prepare(&trailing).unwrap_err(), Error::Trailing);
}

#[test]
fn reject_malformed_counts_kinds_and_bounds() {
    let path = [1., 3., 13., 7., 9., 0.625, 2., 4., 8., 12., 8.];
    let packed = packet(&[EDGE], &[&SQUARE], &[&path]);
    for i in [0, 6, 7, 8, 23] {
        for x in [-1., 0.25, u32::MAX as f64 + 1.] {
            let mut data = packed.clone();
            data[i] = x;
            assert_eq!(prepare(&data).unwrap_err(), Error::Count, "count {i}");
        }
    }
    for (i, x, code) in [
        (0, u32::MAX as f64, Error::Truncated),
        (5, 1., Error::Edge),
        (5, -1., Error::Edge),
        (7, 0., Error::Geometry),
        (8, 2., Error::Geometry),
        (17, 0., Error::Kind),
        (17, 1.5, Error::Kind),
        (17, 4., Error::Kind),
        (18, 14., Error::Bounds),
        (21, 6., Error::Bounds),
        (22, -1., Error::Parameters),
        (23, 0., Error::Geometry),
    ] {
        let mut data = packed.clone();
        data[i] = x;
        assert_eq!(prepare(&data).unwrap_err(), code, "field {i}");
    }
}

#[test]
fn abi_codes_are_stable_and_unique() {
    let errors = [
        Error::Truncated,
        Error::Count,
        Error::Scalar,
        Error::Edge,
        Error::Bounds,
        Error::Kind,
        Error::Geometry,
        Error::Trailing,
        Error::Parameters,
        Error::Output,
    ];
    for (i, e) in errors.iter().enumerate() {
        assert_eq!(e.code(), 11 + i as u32);
        assert!(!e.description().is_empty());
        assert_eq!(e.to_string(), e.description());
    }
}
