# Vein

**A Bevy-inspired game engine for the Blood language — with blazing-fast, sub-second incremental builds.**

Vein unites three purpose-built engines — **Ichor** for graphics, **Osteon** for physics, and **Capillary** for distributed-authority multiplayer. Every image and video below is captured directly from the engine in 4K — with no external post-processing or upscaling.

## Showcases

### Infinite City — Capillary Distributed Authority & Seamless Streaming

An endless low-poly city of roads, sidewalks, parks, and distinct district skylines generated seamlessly on the fly around every player. Under **Capillary**, multiple players drive together without a single bottlenecked server: each player simulates their own vehicle and immediate neighborhood at full responsiveness, distant city blocks smoothly step down their update rate and unload out of memory automatically as cars move on, and if any peer drops out, surviving peers pick up its territory and vehicles instantly with zero interruption.

![Infinite City 4K showcase](site/assets/infinite_city_render.png)

[Watch HD 60fps 4-Part Capillary Video](site/assets/capillary_showcase_hd60.mp4) · [Interactive Chapter Player on GitHub Pages](https://someh2705.github.io/Vein/#capillary)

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

Build your app in a single readable chain and describe entire scenes with natural spatial relationships — no macros, no boilerplate structs.

```blood
let room = vein_scene.scene("studio") { mut s =>
    s.material("walnut", .Wood { r: 0.32, g: 0.20, b: 0.12, roughness: 0.34 })
    s.material("ceramic", .Diffuse { r: 0.92, g: 0.90, b: 0.86, roughness: 0.25 })

    s.group("furniture", vein_math.Vec3.zero()) { mut g =>
        g.spawn(VsnNode.box_shape("table", 2.2, 0.08, 1.0, "walnut").on_top_of("floor", 0.72).as_static())
        g.spawn(VsnNode.sphere("bowl", 0.18, "ceramic").on_top_of("table", 0.0).as_dynamic(1.2, 0.3))
    }
}

vein_app.Engine.new(move state)
    .add_plugin(.Physics2D(move physics_2d))
    .add_plugin(.Render2D(move render_2d))
    .add_system(.Startup, setup_cascade_stage)
    .add_system_if(.FixedUpdate, has_remaining_coins, coin_dispenser)
    .add_system(.FixedUpdate, gear_motor)
    .add_system_if(.Update, vein_app.on_last_frame, enable_final_render)
    .run_headless(ticks, 60u32)
```

## Try It Yourself

```sh
git clone https://github.com/someh2705/Vein.git && cd Vein
blood run --release infinite_city.main
blood run --release glass_room.main
blood run --release nordic_dining.main
blood run --release ocean_balls.main
blood run --release coin_cascade.main
```

[Live Showcase](https://someh2705.github.io/Vein/) · [Guide](docs/AGENDA.md) · [MIT License](LICENSE)
