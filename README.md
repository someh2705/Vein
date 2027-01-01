# Vein

**A Bevy-inspired game engine for the Blood language — with blazing-fast, sub-second incremental builds.**

Vein is a modern game engine powered by the **Ichor** graphics engine. Every image and video below is captured directly from the engine in 4K — with no external post-processing or upscaling.

## Showcases

### Glass Room — Real-Time Lighting & Reflections

Realistic glass refraction, mirror-like metals, and soft indirect light inside a studio room.

![Glass Room 4K showcase](site/assets/glass_room_render.png)

### Nordic Dining — Sunlit Interior Walkthrough

Warm daylight streaming across timber, plaster, and fabric in a Scandinavian dining room.

![Nordic Dining 4K showcase](site/assets/nordic_dining_render.png)

[Watch 4K Walkthrough Video](site/assets/nordic_dining_walkthrough.mp4)

### Ocean Balls — Sunlit Waves & Buoyancy

Thousands of spheres of different materials floating, sinking, and colliding across rolling ocean waves.

![Ocean Balls 4K showcase](site/assets/ocean_balls_render.png)

[Watch 4K Video](site/assets/ocean_balls_4k.mp4)

### Coin Cascade — 2D Physics & Lighting

Coins pouring through spinning gears and jointed arms with soft 2D global lighting.

![Coin Cascade 4K showcase](site/assets/coin_cascade_render.png)

[Watch 4K Video](site/assets/coin_cascade_4k.mp4)

## Clean, Declarative Game Code

Define your data, write focused update steps, and let Vein validate your scene schedule before your game even runs.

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
```

## Try It Yourself

```sh
git clone https://github.com/someh2705/Vein.git && cd Vein
blood run --release glass_room.main
blood run --release nordic_dining.main
blood run --release ocean_balls.main
blood run --release coin_cascade.main
```

[Live Showcase](https://someh2705.github.io/Vein/) · [Guide](docs/AGENDA.md) · [MIT License](LICENSE)
