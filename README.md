# Vein

**A Bevy-inspired game engine for the Blood language — with blazing-fast, sub-second incremental builds.**

100% raw engine output on **Blood `0.0.28`** — zero denoiser, zero upscaling, zero external post-processing.

| Showcase | Preview | Verified Native Output (4 OS threads) |
|---|---|---|
| **`glass_room`**<br>Raw PBR path tracer | ![Glass Room raw 128 SPP path-traced render](site/assets/glass_room_render.png) | `640x360 @ 128 SPP`, max depth `12`, `99` prims / `123` BVH nodes · `240.97M` rays in `35.27 s` · **`6.83 Mrays/sec`** |
| **`ocean_balls`**<br>4,096-ball sunlit ocean | ![4,096 multi-material balls on an 8-octave sunlit ocean](site/assets/ocean_balls_render.png)<br>[Watch `1440p 60fps` MP4](site/assets/ocean_balls_1440p60.mp4) (`11 MB`, `180` frames) | `4,096` balls, `10` densities, `360` substeps in **`310.26 ms`** (**`4.75M` ball-substeps/sec**, `1.74 g`) · `XzCsrGrid` `0.23 ms/step` vs cold `Bvh3D` rebuild `4.67 ms/step` (**`20.28x`**, exact `256 == 256` pairs) |
| **`coin_cascade`**<br>2D rigid bodies & joints | ![2,048 coins pouring through 5 spinning gears and 2 articulated 3-link arms](site/assets/coin_cascade_render.png)<br>[Watch `720p 60fps` MP4](site/assets/coin_cascade_60fps.mp4) (`8.9 MB`, `360` frames) | `2,048` coins (`7/tick` over `360` ticks, ramped `0 -> 2,048`), `5` gears, `2x` 3-link arms (`max_joint_error = 0.000263`) · physics **`946.48 ms`** (`2.63 ms/tick`) · `1280x720` AA SDF **`12.72 ms`** (**`78.6 FPS`**) |

## Clean `App` + `Plugin` + Typed `Access` (`examples/coin_cascade/main.blood`)

```blood
@derive(Copy, std.SoA, Show)
pub struct Coin { pub kind: u32, pub radius: f32 }
impl vein_ecs.Component for Coin { fn type_key() -> str { "coin_cascade::Coin" } }

pub fn coin_dispenser_system(
    mut coins: Coin.SoA, mut disp: Dispenser,
    mut world: vein_physics.PhysicsWorld2DRot, mut rng: CascadeRng,
) { ... }

impl vein_app.Plugin for CoinCascadePlugin {
    fn name(_p: CoinCascadePlugin) -> str { "CoinCascadePlugin" }
    fn build(_p: CoinCascadePlugin, mut app: vein_app.App) {
        let s_disp = app.register_system(.FixedUpdate, "coin_dispenser",
            vein_ecs.Access.new().write<Coin>().res_mut<Dispenser>().res_mut<Physics2DRes>().res_mut<CascadeRng>())
        let s_gear = app.register_system(.FixedUpdate, "gear_motor",
            vein_ecs.Access.new().read<Gear>().res_mut<Physics2DRes>())
        let s_phys = app.register_system(.FixedUpdate, "physics_2d",
            vein_ecs.Access.new().read<Coin>().read<Gear>().res_mut<Physics2DRes>().res_mut<PhysicsStatsRes>())
        let chain = [s_disp, s_gear, s_phys]
        app.order_chain(.FixedUpdate, chain)
    }
}

let _ = vein_app.App.new()
    .with_plugin(vein_app.DefaultPlugins {})
    .with_plugin(vein_app.HeadlessPlugin.new(spec.total_ticks, 60u32))
    .with_plugin(CoinCascadePlugin {})
    .run_stages({ ctx, mut _ctrl => match ctx.label {
        .FixedUpdate => { coin_dispenser_system(mut coins, mut disp, mut world, mut rng); ... },
        .PostUpdate => if stream || ctx.is_last_tick { let _ = raster_frame_system(world, spec, mut bufs) },
        _ => {},
    } })?
```

## Run It

```sh
git clone https://github.com/someh2705/Vein.git && cd Vein
blood run --release glass_room.main
blood run --release ocean_balls.main
blood run --release coin_cascade.main
```

[Live Showcase](https://someh2705.github.io/Vein/) · [Guide](docs/AGENDA.md) · [MIT License](LICENSE)
