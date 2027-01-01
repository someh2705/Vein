# Vein

A game engine written in [Blood](https://github.com/anomalyco/blood). Five small programs exercise its CPU renderer, rigid-body solvers and distributed simulation.

[Open the scene gallery](https://someh2705.github.io/Vein/) · [Architecture](docs/architecture.md) · [Build and test](CONTRIBUTING.md)

[![A glass sphere and a mirror sphere inside a Cornell box](site/assets/glass_room_render.png)](https://someh2705.github.io/Vein/#glass_room)

**Glass Room** · One ceiling light illuminates a Cornell box. Compare the red and green walls in the mirror sphere on the left and the glass sphere on the right. Follow a ray from [camera sampling](pkg/ichor/rt_qmc.blood) through [BVH traversal](pkg/ichor/rt_bvh.blood) to the [edge-aware filter](pkg/ichor/resolve.blood). The default frame uses 128 samples per pixel and up to 12 bounces.

| [Coin Cascade · play](site/assets/cascade.mp4) | [Ocean Balls · play](site/assets/buoyancy.mp4) |
| --- | --- |
| ![Articulated arms below five gears](site/assets/coin_cascade_render.png) | ![Buoyant spheres between wave crests](site/assets/ocean_balls_render.png) |
| Two three-link arms intercept a stream of 1,080 disks. The [test](examples/coin_cascade/coin_cascade_tests.blood) checks pin alignment and the mapping from solver rows to entities. | Six crossing waves drive both the [surface](pkg/ichor/ocean_renderer.blood) and [buoyancy](pkg/osteon/ocean_buoyancy.blood). The gallery uses 288 bodies. The stress test spawns 4,096. |
| [Nordic Dining · play](site/assets/interior.mp4) | [Infinite City · play](site/assets/authority.mp4) |
| ![Window light on a walnut table and folded leaves](site/assets/nordic_dining_render.png) | ![Vehicles and a pedestrian in the procedural city](site/assets/infinite_city_render.png) |
| The [glTF reader](pkg/ichor/glb.blood) loads the [room](examples/nordic_dining/assets/room.glb), fluted vase, pendant shades and saucer. [Folded triangle leaves](examples/nordic_dining/interior.blood) cast two-sided shadows. The interior renderer reuses a radiance cache during the shot. | [Four simulated peers](examples/infinite_city/infinite_city_tests.blood) share a city with 144 vehicles. A test drops peer two at tick 30 and brings it back at tick 50. The peers run inside one process. |

## Build a frame

Use Blood 0.0.30 and Clang on Linux. The [CI workflow](.github/workflows/ci.yml) verifies the compiler archive against its release checksum.

```sh
blood check
blood lint
blood test
blood run --release coin_cascade.main
```

Open `/tmp/vein_coin_cascade.ppm`. Replace `coin_cascade` with `glass_room`, `ocean_balls`, `nordic_dining` or `infinite_city` for the other scenes. Frames are rendered offline. The playback rate of each capture follows its simulation clock.

## How a game installs its systems

From [Coin Cascade](examples/coin_cascade/main.blood), where the app installs this function with `.install(cascade)` after attaching its physics and render plugins.

```blood
priv fn cascade(move app: vein_app.Engine<Cascade>) -> vein_app.Engine<Cascade> {
    app
        .add_system(.Startup, setup_cascade_stage)
        .add_system_if(.FixedUpdate, has_remaining_coins, coin_dispenser)
        .add_system_if(.Update, vein_app.on_last_frame, enable_final_render)
}
```

The dispenser chooses the next coin. `ctx.spawn_disk(coin)` creates its entity and binds its solver row. After the fixed step, the renderer reads the live body components. Game code supplies the colors and layout.

[MIT license](LICENSE)
