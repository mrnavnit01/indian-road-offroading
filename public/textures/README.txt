Optional tiles: grass, mud, gravel, asphalt, rock
Use suffixes _albedo, _normal, _roughness. Formats: webp, png, jpg, jpeg.
Example: asphalt_albedo.jpg, asphalt_normal.png, asphalt_roughness.png.
Use seamless sRGB color, OpenGL tangent normals and linear grayscale roughness. Each missing channel has its own fallback. The runtime resamples to 512 x 512 for a predictable GPU memory budget.
