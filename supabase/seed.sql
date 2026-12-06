-- Configurable development catalogue. Not live stock, verified photography, or commercial offers.
insert into public.categories (id,slug,name,description,image,visible,position) values ('microgreens','microgreens','Microgreens Kits','Small greens. Everyday goodness.','/media/microgreens.webp',true,0) on conflict do nothing;
insert into public.categories (id,slug,name,description,image,visible,position) values ('herbs','herbs','Indoor Herb Kits','From your windowsill to your plate.','/media/kit.webp',true,1) on conflict do nothing;
insert into public.categories (id,slug,name,description,image,visible,position) values ('seeds','seeds','Seeds & Refills','A fresh start for your next harvest.','/media/seed.webp',true,2) on conflict do nothing;
insert into public.categories (id,slug,name,description,image,visible,position) values ('accessories','accessories','Growing Essentials','Thoughtful tools for little gardens.','/media/tray.webp',true,3) on conflict do nothing;
insert into public.categories (id,slug,name,description,image,visible,position) values ('gifts','gifts','Gift Kits','Give something that keeps growing.','/media/kit.webp',true,4) on conflict do nothing;
insert into public.products (visible,created_at,difficulty,activation_type,images,id,slug,name,category_id,description,price,stock,image,highlights,included,instructions,timeline,featured) values (true,'2026-12-01T00:00:00Z','Beginner friendly','microgreens',ARRAY['/media/microgreens.webp','/media/kit.webp','/media/seed.webp']::text[],'microgreens-starter','microgreens-starter-kit','Microgreens Starter Kit','microgreens','Your first little harvest, made simple. A thoughtfully assembled kit to bring fresh, homegrown greens to your everyday meals.',79900,24,'/media/microgreens.webp',ARRAY['Designed for small spaces','Reusable growing trays','Step-by-step growing guide','No garden experience needed']::text[],ARRAY['2 reusable growing trays','Radish and sunflower seed packs','Cocopeat growing medium','Printed getting-started guide']::text[],ARRAY['Hydrate the cocopeat and spread it evenly in your tray.','Scatter seeds evenly over the surface and mist gently.','Keep covered until germination, checking moisture daily.','Move into bright indirect light and harvest with clean scissors.']::text[],'7–14 days, depending on seed and conditions',true) on conflict do nothing;
insert into public.products (visible,created_at,difficulty,activation_type,images,id,slug,name,category_id,description,price,stock,image,highlights,included,instructions,timeline,featured) values (true,'2026-12-01T00:00:00Z','Beginner friendly','herbs',ARRAY[]::text[],'indoor-herb-kit','indoor-herb-growing-kit','Indoor Herb Growing Kit','herbs','A fragrant little kitchen garden. Grow basil, coriander and mint in a sunny corner of your home.',129900,18,'/media/kit.webp',ARRAY['Kitchen windowsill friendly','Three varieties of culinary herbs','Reusable pots','A gentle introduction to growing']::text[],ARRAY['3 growing pots','Basil, coriander and mint seeds','Cocopeat discs','Herb care guide']::text[],ARRAY['Soak growing discs and fill the pots.','Sow seeds following the included seed-specific depth guide.','Place near a bright window and keep soil lightly moist.','Thin seedlings and harvest leaves once plants are established.']::text[],'3–8 weeks; varies by herb',true) on conflict do nothing;
insert into public.products (visible,created_at,difficulty,activation_type,images,id,slug,name,category_id,description,price,stock,image,highlights,included,instructions,timeline,featured) values (true,'2026-12-01T00:00:00Z','Beginner friendly',null,ARRAY[]::text[],'sunflower-seeds','sunflower-microgreens-seeds','Sunflower Microgreens Seeds','seeds','Fresh starts for crunchy, vibrant sunflower shoots. A refill for your next growing adventure.',19900,50,'/media/sunflower.webp',ARRAY['For microgreens growing','Suited to shallow trays','Seed-specific growing guide']::text[],ARRAY['1 seed pack, 50 g','Growing instructions']::text[],ARRAY['Soak according to the packet instructions.','Sow densely into moist medium.','Mist daily and expose to indirect light after sprouting.','Harvest above the growing medium.']::text[],'8–14 days',true) on conflict do nothing;
insert into public.products (visible,created_at,difficulty,activation_type,images,id,slug,name,category_id,description,price,stock,image,highlights,included,instructions,timeline,featured) values (true,'2026-12-01T00:00:00Z','Beginner friendly',null,ARRAY[]::text[],'radish-seeds','radish-microgreens-seeds','Radish Microgreens Seeds','seeds','A peppery little addition to your plate. Discover the joy of quick-growing radish shoots.',14900,45,'/media/radish.webp',ARRAY['Quick-growing variety','Peppery flavour','Suitable for beginner growers']::text[],ARRAY['1 seed pack, 30 g','Growing instructions']::text[],ARRAY['Spread seeds onto moist growing medium.','Mist gently and cover until sprouts appear.','Move to bright indirect light.','Harvest shoots with clean scissors.']::text[],'5–10 days',false) on conflict do nothing;
insert into public.products (visible,created_at,difficulty,activation_type,images,id,slug,name,category_id,description,price,stock,image,highlights,included,instructions,timeline,featured) values (true,'2026-12-01T00:00:00Z','Beginner friendly',null,ARRAY[]::text[],'basil-seeds','basil-seeds','Basil Seeds','seeds','The beginning of a fragrant windowsill garden. Grow fresh basil for your favourite recipes.',9900,40,'/media/basil.webp',ARRAY['For pots and containers','A kitchen garden favourite','Seed-specific guide included']::text[],ARRAY['1 seed pack, 5 g','Sowing instructions']::text[],ARRAY['Sow shallowly in moist medium.','Keep in a warm, bright spot.','Water gently, avoiding waterlogged soil.','Pinch tips once the plant is well established.']::text[],'4–8 weeks to first leaves',false) on conflict do nothing;
insert into public.products (visible,created_at,difficulty,activation_type,images,id,slug,name,category_id,description,price,stock,image,highlights,included,instructions,timeline,featured) values (true,'2026-12-01T00:00:00Z','Beginner friendly',null,ARRAY[]::text[],'cocopeat','cocopeat-growing-medium','Cocopeat Growing Medium','accessories','A light, moisture-retaining foundation for your little garden. Simply hydrate and start growing.',17900,35,'/media/seed.webp',ARRAY['Compact and easy to store','Holds moisture','Suitable for growing trays']::text[],ARRAY['1 compressed cocopeat block, 500 g']::text[],ARRAY['Place the block in a large container.','Add water gradually and allow to expand.','Fluff by hand and drain excess water.','Use as a growing medium; add nutrition as plants require.']::text[],'Ready after hydration',false) on conflict do nothing;
insert into public.products (visible,created_at,difficulty,activation_type,images,id,slug,name,category_id,description,price,stock,image,highlights,included,instructions,timeline,featured) values (true,'2026-12-01T00:00:00Z','Beginner friendly',null,ARRAY[]::text[],'growing-tray','reusable-growing-tray','Reusable Growing Tray','accessories','Made for many little harvests. A simple, sturdy growing tray for your microgreens routine.',24900,30,'/media/tray.webp',ARRAY['Reusable design','Compact footprint','Easy to clean']::text[],ARRAY['1 growing tray, approximately 25 × 15 cm']::text[],ARRAY['Clean before use.','Fill with a shallow layer of growing medium.','Sow seeds and mist.','Wash thoroughly between growing cycles.']::text[],'For repeated growing cycles',false) on conflict do nothing;
insert into public.products (visible,created_at,difficulty,activation_type,images,id,slug,name,category_id,description,price,stock,image,highlights,included,instructions,timeline,featured) values (true,'2026-12-01T00:00:00Z','Beginner friendly','bundle',ARRAY[]::text[],'beginner-bundle','beginner-gardening-bundle','The Little Garden Bundle','gifts','A thoughtful invitation to slow down and grow. Our starter kit and growing essentials, brought together.',179900,12,'/media/kit.webp',ARRAY['A meaningful growing gift','All the essentials together','Beginner friendly instructions']::text[],ARRAY['Microgreens starter kit','Indoor herb seed selection','Extra cocopeat block','Growing journal']::text[],ARRAY['Choose a bright spot for your garden.','Set up your trays using the included guide.','Follow the seed-specific care instructions.','Note your progress and enjoy each small milestone.']::text[],'First greens in 7–14 days',true) on conflict do nothing;
insert into public.articles (id,slug,title,excerpt,image,published,created_at,body) values ('microgreens-guide','grow-microgreens-at-home','A little tray. Your first harvest.','A simple guide to growing microgreens at home, one small step at a time.','/media/microgreens.webp',true,'2026-12-01T00:00:00Z','Microgreens are young edible seedlings harvested just above the growing medium. A bright windowsill and a shallow tray are a good place to start.

Start clean
Wash your tray, hands and tools before sowing. Choose seeds intended for edible microgreens and follow the packet guidance. Some seeds need soaking; others do not.

Sow and mist
Hydrate your growing medium, spread a shallow even layer and sow without overcrowding. Mist gently. Follow your seed guide for covering and germination. Keep the medium moist, never waterlogged.

Let there be light
Once germinated, move the tray to bright indirect light with good airflow. Rotate it occasionally for even growth.

Harvest thoughtfully
Use clean scissors to cut above the medium. Rinse before eating. Discard any tray that develops mould, an unpleasant smell or unusual discolouration. Timelines vary by seed, warmth and light. Wash trays before the next cycle.') on conflict do nothing;
insert into public.articles (id,slug,title,excerpt,image,published,created_at,body) values ('indoor-guide','beginners-guide-indoor-gardening','Your windowsill has potential.','Find the right light, pick your plants, and make a little room for nature.','/media/monstera.webp',true,'2026-12-01T00:00:00Z','You do not need a balcony to begin gardening. Start with one container and a bright spot you see every day.

Understand your light
Watch how sunlight moves across your home. Most culinary herbs enjoy several hours of good light. Keep new seedlings away from harsh midday sun until established.

Water with attention
Check moisture with your finger rather than watering to a rigid schedule. Containers need drainage. Empty standing water from saucers.

Keep it simple
Start with one or two varieties. Read the seed-specific guide and note when you sowed. Growing takes practice, and a slow start is part of learning.') on conflict do nothing;
insert into public.articles (id,slug,title,excerpt,image,published,created_at,body) values ('herb-guide','best-herbs-kitchen','Fresh flavour starts at home.','Meet the herbs that make a kitchen garden feel right at home.','/media/kit.webp',true,'2026-12-01T00:00:00Z','Fresh herbs bring a little delight to everyday cooking. Pick varieties you already love to use.

Basil
Basil likes warmth and bright light. Keep the medium evenly moist and pinch growing tips once established to encourage branching.

Coriander
Sow directly where it will grow. Coriander can bolt quickly in hot weather, so choose a cooler bright spot and sow small batches.

Mint
Mint grows vigorously once established. Give it its own pot, bright light and consistent moisture. Seeds can take patience; follow the packet guidance.

Harvest gently
Take a few leaves at a time and leave enough growth for the plant to recover. Never remove all the foliage at once.') on conflict do nothing;
insert into public.articles (id,slug,title,excerpt,image,published,created_at,body) values ('mistakes-guide','common-indoor-gardening-mistakes','Small changes. Happier plants.','The common growing missteps, and the simple habits that help.','/media/seed.webp',true,'2026-12-01T00:00:00Z','Most growing problems begin with a mismatch between the plant and its environment. Observation is your best tool.

Too much water
Wet roots need air as well as water. Check moisture and drainage before watering again.

Too little light
Long, leaning stems can indicate insufficient light. Move gradually to a brighter position and rotate containers.

Sowing too densely
Overcrowded seedlings compete for light and airflow. Follow the packet spacing and thin when needed.

Expecting instant results
Germination and growth depend on temperature, light and seed variety. Keep notes, change one thing at a time, and give yourself room to learn.') on conflict do nothing;
insert into public.site_content (key,value) values ('announcement','A little green goes a long way. Start your growing journey.') on conflict do nothing;
