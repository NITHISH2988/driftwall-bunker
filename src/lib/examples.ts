export type Example = {
  id: string;
  title: string;
  blurb: string;
  code: string;
  tests?: boolean;
};

export const examples: Example[] = [
  {
    id: "hello",
    title: "Hello",
    blurb: "A small binary. Run it, then try format and assembly.",
    code: `fn main() {
    let stages = ["lex", "parse", "typecheck", "codegen"];
    println!("pipeline");
    for (index, stage) in stages.iter().enumerate() {
        println!("{:>2}  {stage}", index + 1);
    }
}
`,
  },
  {
    id: "fib",
    title: "Fibonacci",
    blurb: "A loop, two accumulators, and a formatted table.",
    code: `fn fib(n: u32) -> u64 {
    let mut a = 0u64;
    let mut b = 1u64;
    for _ in 0..n {
        let next = a + b;
        a = b;
        b = next;
    }
    a
}

fn main() {
    for n in 0..12 {
        println!("fib({n}) = {}", fib(n));
    }
}
`,
  },
  {
    id: "own",
    title: "Ownership",
    blurb: "Borrow first, then move. The second use of greeting would not compile.",
    code: `fn take(value: String) {
    println!("owned: {value}");
}

fn main() {
    let greeting = String::from("still borrowed");
    println!("len = {}", greeting.len());
    let view: &String = &greeting;
    println!("view: {view}");
    take(greeting);
}
`,
  },
  {
    id: "enums",
    title: "Enums",
    blurb: "A match over shapes, with a struct-like variant.",
    code: `enum Shape {
    Circle(f64),
    Rect { w: f64, h: f64 },
}

fn area(shape: &Shape) -> f64 {
    match shape {
        Shape::Circle(r) => std::f64::consts::PI * r * r,
        Shape::Rect { w, h } => w * h,
    }
}

fn main() {
    let shapes = [Shape::Circle(2.0), Shape::Rect { w: 3.0, h: 4.0 }];
    for shape in &shapes {
        println!("{:.2}", area(shape));
    }
}
`,
  },
  {
    id: "result",
    title: "Results",
    blurb: "Result and the question mark, without panicking.",
    code: `fn parse_positive(raw: &str) -> Result<u32, String> {
    let n: u32 = raw
        .parse()
        .map_err(|_| format!("not a number: {raw}"))?;
    if n == 0 {
        Err("zero is not positive".into())
    } else {
        Ok(n)
    }
}

fn main() {
    for sample in ["4", "0", "nope"] {
        match parse_positive(sample) {
            Ok(n) => println!("{sample} -> {n}"),
            Err(err) => println!("{sample} -> error: {err}"),
        }
    }
}
`,
  },
  {
    id: "iter",
    title: "Iterators",
    blurb: "Filter, map, and collect. No index arithmetic.",
    code: `fn main() {
    let words = ["kiln", "forge", "ingot", "quench", "ore"];
    let line = words
        .iter()
        .filter(|word| word.len() > 4)
        .map(|word| word.to_uppercase())
        .collect::<Vec<_>>()
        .join(", ");
    println!("{line}");
}
`,
  },
  {
    id: "traits",
    title: "Traits",
    blurb: "A trait, one impl, and a call through the method.",
    code: `trait Greet {
    fn hello(&self) -> String;
}

struct Person {
    name: String,
}

impl Greet for Person {
    fn hello(&self) -> String {
        format!("hello, {}", self.name)
    }
}

fn main() {
    let person = Person {
        name: "Ada".into(),
    };
    println!("{}", person.hello());
}
`,
  },
  {
    id: "tests",
    title: "Tests",
    blurb: "Turns on test mode, so this runs as cargo test rather than the binary.",
    tests: true,
    code: `fn add(a: i32, b: i32) -> i32 {
    a + b
}

fn main() {
    println!("{}", add(2, 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_and_two() {
        assert_eq!(add(2, 2), 4);
    }

    #[test]
    fn zero() {
        assert_eq!(add(0, 0), 0);
    }
}
`,
  },
  {
    id: "mismatch",
    title: "Mismatch",
    blurb: "A type error on purpose. Run it and jump from the diagnostic to the line.",
    code: `fn main() {
    let count: i32 = "twelve";
    println!("{count}");
}
`,
  },
];

export const defaultExample = examples[0]!;
