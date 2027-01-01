//! Static geometry for the primary household vacancy test.
//!
//! The prepared lot owns the fixed edges, ring tests and segment geometry.
//! The editor retains center distances, scores, ties and mutable reservations.
#![forbid(unsafe_code)]

use core::{fmt, ops::Range};

/// Stable internal bridge errors. Editor diagnostics remain separate.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u32)]
pub enum Error {
    Truncated = 11,
    Count,
    Scalar,
    Edge,
    Bounds,
    Kind,
    Geometry,
    Trailing,
    Parameters,
    Output,
}

impl Error {
    pub const fn code(self) -> u32 {
        self as u32
    }

    pub const fn description(self) -> &'static str {
        match self {
            Self::Truncated => "truncated placement stream",
            Self::Count => "invalid placement count",
            Self::Scalar => "non-finite placement value",
            Self::Edge => "invalid placement edge length",
            Self::Bounds => "inverted obstacle bounds",
            Self::Kind => "unsupported obstacle kind",
            Self::Geometry => "missing placement geometry",
            Self::Trailing => "trailing placement data",
            Self::Parameters => "invalid width or radius",
            Self::Output => "insufficient output capacity",
        }
    }
}

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.description())
    }
}

impl core::error::Error for Error {}
type Result<T> = core::result::Result<T, Error>;

struct Stream<'a>(&'a [f64]);
impl Stream<'_> {
    fn read<const N: usize>(&mut self) -> Result<[f64; N]> {
        if self.0.iter().take(N).any(|x| !x.is_finite()) {
            return Err(Error::Scalar);
        }
        let (fields, rest) = self.0.split_first_chunk().ok_or(Error::Truncated)?;
        self.0 = rest;
        Ok(*fields)
    }

    // Validate exact Wasm32 indices and the remaining input before allocation.
    fn count(&mut self, minimum: usize, stride: usize) -> Result<usize> {
        let [value] = self.read()?;
        match value as usize {
            n if n as f64 != value || n > u32::MAX as usize => Err(Error::Count),
            n if n < minimum => Err(Error::Geometry),
            n if n > self.0.len() / stride => Err(Error::Truncated),
            n => Ok(n),
        }
    }
}

type Bounds = [f64; 4];
const OBSTACLE_HEADER: usize = 6;
const CANDIDATES_PER_EDGE: usize = 15;

// Precomputing these once avoids repeated min/max and scalar products on
// thousands of candidates. Repeated points use the same fallback as JS.
#[derive(Debug)]
struct Segment {
    origin: [f64; 2],
    delta: [f64; 2],
    denominator: f64,
    bounds: Bounds,
}

impl Segment {
    fn new([ax, ay]: [f64; 2], [bx, by]: [f64; 2]) -> Self {
        let (dx, dy) = (bx - ax, by - ay);
        let d2 = dx * dx + dy * dy;
        Self {
            origin: [ax, ay],
            delta: [dx, dy],
            denominator: if d2 == 0.0 { 1.0 } else { d2 },
            bounds: [ax.min(bx), ax.max(bx), ay.min(by), ay.max(by)],
        }
    }
}

#[derive(Debug)]
struct Ring {
    segments: Range<usize>,
    bounds: Option<Bounds>,
    margin: f64,
    inside: Option<bool>,
}

#[derive(Debug)]
pub struct Lot {
    edges: Vec<[f64; 5]>,
    rings: Vec<Ring>,
    segments: Vec<Segment>,
}

fn reserved<T>(n: usize) -> Result<Vec<T>> {
    let mut items = Vec::new();
    items.try_reserve_exact(n).map_err(|_| Error::Count)?;
    Ok(items)
}

/// Parse [edge_count, (ax, ay, u, v, length)*, obstacle_count, parcel,
/// obstacles*]. Closed shapes store a ring count. A path or ring stores a
/// point count followed by x,y pairs. Only lines include explicit padding.
pub fn prepare(input: &[f64]) -> Result<Lot> {
    let mut stream = Stream(input);
    let count = stream.count(0, 5)?;
    count.checked_mul(CANDIDATES_PER_EDGE).ok_or(Error::Count)?;
    let mut edges = reserved(count)?;
    for _ in 0..count {
        let edge: [f64; 5] = stream.read()?;
        if edge[4] <= 1.0 {
            return Err(Error::Edge);
        }
        edges.push(edge);
    }
    let obstacles = stream.count(0, OBSTACLE_HEADER)?;
    // count() guarantees room for all headers. Each segment consumes at
    // least one distinct packed point, so this covers even a closed ring.
    let max_segments = (stream.0.len() - obstacles * OBSTACLE_HEADER) / 2;
    let mut lot = Lot {
        edges,
        rings: reserved(obstacles + 1)?,
        segments: reserved(max_segments)?,
    };
    lot.add(&mut stream, None, Shape::Parcel)?;
    for _ in 0..obstacles {
        let [tag, left, right, bottom, top] = stream.read()?;
        if left > right || bottom > top {
            return Err(Error::Bounds);
        }
        let shape = match tag {
            1.0 => Shape::Line(stream.read::<1>()?[0]),
            2.0 => Shape::BuildingOrWater,
            3.0 => Shape::Terrain,
            _ => return Err(Error::Kind),
        };
        lot.add(&mut stream, Some([left, right, bottom, top]), shape)?;
    }
    if !stream.0.is_empty() {
        return Err(Error::Trailing);
    }
    Ok(lot)
}

enum Shape {
    Parcel,
    Line(f64),
    BuildingOrWater,
    Terrain,
}

impl Lot {
    fn add(&mut self, stream: &mut Stream, bounds: Option<Bounds>, shape: Shape) -> Result<()> {
        let closed = !matches!(shape, Shape::Line(_));
        let count = if closed { stream.count(1, 1)? } else { 1 };
        for i in 0..count {
            let (margin, inside) = match shape {
                Shape::Parcel => (0.18, Some(i == 0)),
                Shape::Line(pad) if pad < 0.0 => return Err(Error::Parameters),
                Shape::Line(pad) => (pad, None),
                Shape::BuildingOrWater => (0.55, (i == 0).then_some(false)),
                Shape::Terrain => (0.8, None),
            };
            let n = stream.count(if closed { 3 } else { 1 }, 2)?;
            let start = self.segments.len();
            self.rings.try_reserve(1).map_err(|_| Error::Count)?;
            self.segments.try_reserve(n).map_err(|_| Error::Count)?;
            // n > 0 and 2*n available. Closed rings start at the last point.
            let mut a = if closed {
                [stream.0[n * 2 - 2], stream.0[n * 2 - 1]]
            } else {
                stream.read()?
            };
            for _ in usize::from(!closed)..n {
                let b = stream.read()?;
                self.segments.push(Segment::new(a, b));
                a = b;
            }
            self.rings.push(Ring {
                segments: start..self.segments.len(),
                bounds,
                margin,
                inside,
            });
        }
        Ok(())
    }

    #[inline]
    fn vacant(&self, x: f64, y: f64, radius: f64) -> bool {
        for ring in &self.rings {
            // Bounds are pre-expanded in JS. Preserve which operand gets the
            // radius here and in segment checks for exact floating-point ties.
            if let Some([x0, x1, y0, y1]) = ring.bounds {
                if x + radius < x0 || x - radius > x1 || y + radius < y0 || y - radius > y1 {
                    continue;
                }
            }
            let r = radius + ring.margin;
            let mut hit = false;
            for edge in &self.segments[ring.segments.clone()] {
                let [x0, x1, y0, y1] = edge.bounds;
                if y < y0 - r || y > y1 + r {
                    continue;
                }
                let [dx, dy] = edge.delta;
                let (u, v) = (x - edge.origin[0], y - edge.origin[1]);
                // Even a distant edge can toggle containment.
                if ring.inside.is_some() && y >= y0 && y < y1 && u < dx * v / dy {
                    hit = !hit;
                }
                if x < x0 - r || x > x1 + r {
                    continue;
                }
                let t = ((u * dx + v * dy) / edge.denominator).clamp(0.0, 1.0);
                let (du, dv) = (u - t * dx, v - t * dy);
                if du * du + dv * dv <= r * r {
                    return false;
                }
            }
            if ring.inside.is_some_and(|expected| hit != expected) {
                return false;
            }
        }
        true
    }

    /// Independent static vacancy probe.
    pub fn query(&self, x: f64, y: f64, radius: f64) -> bool {
        radius >= 0.0 && [x, y, radius].into_iter().all(f64::is_finite) && self.vacant(x, y, radius)
    }

    pub fn capacity(&self) -> usize {
        self.edges.len() * CANDIDATES_PER_EDGE
    }

    fn visit<F>(&self, width: f64, radius: f64, room: usize, mut emit: F) -> Result<usize>
    where
        F: FnMut(usize, f64, f64),
    {
        if !width.is_finite() || !radius.is_finite() || width < 0.0 || radius < 0.0 {
            return Err(Error::Parameters);
        }
        let eligible = self.edges.iter().filter(|e| e[4] >= width + 0.65);
        if room < self.capacity() && room < eligible.clone().count() * CANDIDATES_PER_EDGE {
            return Err(Error::Output);
        }
        let mut i = 0;
        for &[ax, ay, u, v, len] in eligible {
            for depth in [radius + 0.36, radius + 1.43, radius + 2.8] {
                for t in [0.5, 0.025, 0.975, 0.29, 0.71] {
                    let d = width / 2.0 + 0.32 + t * (len - width - 0.64);
                    let x = (ax + d * u) - depth * v;
                    let y = (ay + d * v) + depth * u;
                    if !x.is_finite() || !y.is_finite() {
                        return Err(Error::Scalar);
                    }
                    emit(i, x, y);
                    i += 1;
                }
            }
        }
        Ok(i)
    }

    /// One flag per eligible candidate in original edge/depth/offset order.
    pub fn batch(&self, width: f64, radius: f64, out: &mut [u8]) -> Result<usize> {
        self.visit(width, radius, out.len(), |i, x, y| {
            out[i] = u8::from(self.vacant(x, y, radius))
        })
    }

    /// Diagnostic interleaved coordinates. Returns the number of points.
    pub fn positions(&self, width: f64, radius: f64, xy: &mut [f64]) -> Result<usize> {
        self.visit(width, radius, xy.len() / 2, |i, x, y| {
            xy[2 * i] = x;
            xy[2 * i + 1] = y;
        })
    }
}
