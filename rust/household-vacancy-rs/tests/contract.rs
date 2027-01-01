//! Public adapter contract. Real serialized batches are checked separately by
//! the JS recorder and the browser replay, including the plain-array type.
use household_vacancy_rs::port::household_vacancy;

fn parcel() -> Vec<f64> {
    // One eastbound edge, no obstacles, a rectangular outer ring.
    vec![
        1., 0., 0., 1., 0., 10., 0., 1., 4., 0., 0., 10., 0., 10., 8., 0., 8.,
    ]
}

#[test]
fn ordinary_lot_keeps_primary_pass_order_and_narrow_edge_rule() {
    let clear = household_vacancy(parcel(), 1., 0.3).unwrap();
    assert_eq!(clear, [1.; 15]);
    assert!(household_vacancy(parcel(), 10., 0.3).unwrap().is_empty());
    let mut with_road = parcel();
    with_road[6] = 1.;
    with_road.extend([1., 0., 10., 0.66, 0.66, 0., 2., 0., 0.66, 10., 0.66]);
    let result = household_vacancy(with_road, 1., 0.3).unwrap();
    assert_eq!(result.len(), 15);
    assert_eq!(result[..5], [0.; 5]);
    assert_eq!(result[5..], [1.; 10]);
}

#[test]
fn dimensions_fail_before_lot_parsing() {
    for (width, radius) in [(-1., 0.), (0., -1.), (f64::INFINITY, 1.), (1., f64::NAN)] {
        let error = household_vacancy(Vec::new(), width, radius).unwrap_err();
        assert_eq!(error, "RangeError: invalid household dimensions");
    }
}

#[test]
fn reject_truncated_extended_and_overflowing_geometry() {
    let mut truncated = parcel();
    truncated.pop();
    let mut extended = parcel();
    extended.push(0.);
    let mut overflow = parcel();
    overflow[3] = f64::MAX;
    for lot in [vec![], truncated, extended, overflow] {
        let error = household_vacancy(lot, 1., 0.3).unwrap_err();
        assert_eq!(error, "RangeError: invalid household lot");
    }
}
