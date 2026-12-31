# Vein

**A Bevy-inspired game engine for the Blood language — with blazing-fast, sub-second incremental builds.**

100% raw engine output on **Blood `0.0.28`** — zero denoiser, zero upscaling, zero external post-processing.

| Showcase | Preview | Verified Native Output (4 OS threads) |
|---|---|---|
| **`glass_room`**<br>Raw PBR path tracer | ![Glass Room raw 128 SPP path-traced render](site/assets/glass_room_render.png) | `640x360 @ 128 SPP`, max depth `12`, `99` prims / `123` BVH nodes · `240.97M` rays in `35.27 s` · **`6.83 Mrays/sec`** |
| **`ocean_balls`**<br>4,096-ball sunlit ocean | ![4,096 multi-material balls on an 8-octave sunlit ocean](site/assets/ocean_balls_render.png)<br>[Watch `1440p 60fps` MP4](site/assets/ocean_balls_1440p60.mp4) (`11 MB`, `180` frames) | `4,096` balls, `10` densities, `360` substeps in **`310.26 ms`** (**`4.75M` ball-substeps/sec**, `1.74 g`) · `XzCsrGrid` `0.23 ms/step` vs cold `Bvh3D` rebuild `4.67 ms/step` (**`20.28x`**, exact `256 == 256` pairs) |
| **`coin_cascade`**<br>2D rigid bodies & joints | ![2,048 coins pouring through 5 spinning gears and 2 articulated 3-link arms](site/assets/coin_cascade_render.png)<br>[Watch `720p 60fps` MP4](site/assets/coin_cascade_60fps.mp4) (`8.9 MB`, `360` frames) | `2,048` coins (`7/tick` over `360` ticks, ramped `0 -> 2,048`), `5` gears, `2x` 3-link arms (`max_joint_error = 0.000263`) · physics **`946.48 ms`** (`2.63 ms/tick`) · `1280x720` AA SDF **`12.72 ms`** (**`78.6 FPS`**) |

## Real ECS + Blood Effects (`examples/coin_cascade/main.blood`)

```blood
@derive(Copy, std.SoA, Show)
pub struct Coin {
    pub kind: u32,
    pub radius: f32,
}

priv layer CascadeSystems: vein_ecs.StageSystem needs { CascadeSlot } {
    fn run(sys_id: u64) -> u64 { CascadeSlot.run_stage(sys_id); sys_id }
}

pub fn build_cascade_plan() -> (vein_ecs.ParallelStagePlan, u64, u64, u64, u64) fails { vein_ecs.ScheduleError } {
    let sched = vein_ecs.Schedule.for_label(.FixedUpdate)
    let s_disp = sched.add_system("coin_dispenser", vein_ecs.AccessSet.write(vein_ecs.AccessSet.bit(0u32)))
    let s_gear = sched.add_system("gear_motor", vein_ecs.AccessSet.write(vein_ecs.AccessSet.bit(1u32)))
    let s_phys = sched.add_system("physics_2d", vein_ecs.AccessSet.read_write(0b11u64, 0b111u64))
    let s_draw = sched.add_system("raster_frame", vein_ecs.AccessSet.read(0b111u64))
    sched.before(s_disp, s_phys)
    sched.before(s_gear, s_phys)
    sched.before(s_phys, s_draw)
    (vein_ecs.ParallelStagePlan.compile(sched)?, s_disp, s_gear, s_phys, s_draw)
}
```

## Run It

```sh
git clone https://github.com/someh2705/Vein.git && cd Vein
blood run --release glass_room.main
blood run --release ocean_balls.main
blood run --release coin_cascade.main
```

[Live Showcase](https://someh2705.github.io/Vein/) · [Guide](docs/AGENDA.md) · [MIT License](LICENSE)
