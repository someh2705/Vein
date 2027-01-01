# Reading the examples

Build the [first frame](../README.md#build-a-frame), then choose a scene to follow through the engine.

1. [Coin Cascade](../examples/coin_cascade/main.blood) registers three systems. Follow a disk from the dispenser to `Ctx.spawn_disk`, the fixed step and the render buffer.
2. [Ocean Balls](../examples/ocean_balls/scene.blood) defines a crossing sea. Change one wave direction and compare the water surface with the bodies that float on it.
3. [Glass Room](../examples/glass_room/chamber.blood) places lights and glass. Change the index of refraction on the central sphere and compare the positions of the two illuminated window strips.
4. [Nordic Dining](../examples/nordic_dining/interior.blood) constructs leaves from triangles. Follow their intersections through the [two-sided primitive](../pkg/ichor/triangle.blood).
5. [Infinite City](../examples/infinite_city/infinite_city_tests.blood) simulates a peer failure. Inspect the tick schedule and the recovery assertions.

[Ownership and limitations](architecture.md) · [Gallery](https://someh2705.github.io/Vein/)
