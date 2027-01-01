# Vein

**A Bevy-inspired game engine for the Blood language — with blazing-fast, sub-second incremental builds.**

100% raw **Ichor** graphics engine output on **Blood `0.0.28`** — zero denoiser, zero upscaling, zero external post-processing.

| Showcase | Preview | Verified Native Output (4 OS threads) |
|---|---|---|
| **`glass_room`**<br>Ichor Path Tracer +<br>2025–2026 ECS ReSTIR-CGNS | ![Glass Room raw 128 SPP path-traced render](site/assets/glass_room_render.png) | **Offline 128 SPP QMC+NEE**: `640x360`, `99` prims · `240.97M` rays in `35.27 s` (`6.83 Mrays/sec`)<br>**Ichor ECS ReSTIR-CGNS** (SIGGRAPH 2025 Reservoir Splatting + HPG 2026 CGNS + EG 2026 Pairwise MIS + GT7 2025): **`199.7 ms/frame` (`5.0 FPS`, `176.6x`/frame)** · 16-frame converged in **`3.20 s` (`11.0x` faster)** |
| **`ocean_balls`**<br>4,096-ball sunlit ocean | ![4,096 multi-material balls on an 8-octave sunlit ocean](site/assets/ocean_balls_render.png)<br>[Watch `1440p 60fps` MP4](site/assets/ocean_balls_1440p60.mp4) (`11 MB`, `180` frames) | `4,096` balls, `10` densities, `360` substeps in **`310.26 ms`** (**`4.75M` ball-substeps/sec**, `1.74 g`) · `XzCsrGrid` `0.23 ms/step` vs cold `Bvh3D` rebuild `4.67 ms/step` (**`20.28x`**, exact `256 == 256` pairs) |
| **`coin_cascade`**<br>2D rigid bodies & joints | ![2,048 coins pouring through 5 spinning gears and 2 articulated 3-link arms](site/assets/coin_cascade_render.png)<br>[Watch `720p 60fps` MP4](site/assets/coin_cascade_60fps.mp4) (`8.9 MB`, `360` frames) | `2,048` coins (`7/tick` over `360` ticks, ramped `0 -> 2,048`), `5` gears, `2x` 3-link arms (`max_joint_error = 0.000263`) · physics **`946.48 ms`** (`2.63 ms/tick`) · `1280x720` AA SDF **`12.72 ms`** (**`78.6 FPS`**) |

## Compile-Time ECS & Zero-Match `Runner` (`examples/coin_cascade/main.blood`)

```blood
@derive(Copy, std.SoA, Show, vein_ecs.Component)
pub struct Coin { pub kind: u32, pub radius: f32 }

@derive(vein_ecs.System)
pub fn coin_dispenser_system(
    mut coins: Coin.SoA, mut disp: Dispenser,
    mut physics: vein_physics.PhysicsWorld2DRot, mut rng: CascadeRng,
) { ... }

@derive(vein_app.Plugin)
pub struct CoinCascadePlugin {
    fixed_update: (coin_dispenser_system.System, gear_motor_system.System, physics_2d_system.System),
    post_update: raster_frame_system.System,
}

@derive(vein_app.Schedule)
pub struct CoinCascadeSchedule { world: CascadeWorld, plugins: CoinCascadePlugin }

let done = vein_app.Runner.headless(spec.total_ticks, 60u32).run_fixed(
    move world,
    { mut w, move _time => {
        coin_dispenser_system(mut w.coins, mut w.disp, mut w.physics, mut w.rng)
        gear_motor_system(w.gears, mut w.physics)
        physics_2d_system(mut w.physics, w.cfg, w.spec, mut w.stats, mut w.timings)
    } },
    { mut w, move _time, move frame, mut _ctrl =>
        raster_frame_system(w.physics, w.spec, w.stream, frame, mut w.bufs, mut w.timings)
    },
)
```

## Run It

```sh
git clone https://github.com/someh2705/Vein.git && cd Vein
blood run --release glass_room.main
blood run --release ocean_balls.main
blood run --release coin_cascade.main
```

[Live Showcase](https://someh2705.github.io/Vein/) · [Guide](docs/AGENDA.md) · [MIT License](LICENSE)
