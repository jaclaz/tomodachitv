ALTER TABLE public.collection_follows ADD COLUMN IF NOT EXISTS categories text[];
ALTER TABLE public.curated_collections ADD COLUMN IF NOT EXISTS company_ids int[];
INSERT INTO public.curated_collections (slug,name,description,keyword_query,accent,position,company_ids) VALUES
('studio-ghibli','Studio Ghibli','Miyazaki, Takahata and the whole Ghibli catalogue.','','matcha',10,ARRAY[10342]),
('disney-animation','Walt Disney Animation','The Disney animated classics, from Snow White to today.','','salmon',11,ARRAY[6125]),
('pixar','Pixar','Every Pixar feature and series.','','tamago',12,ARRAY[3]),
('dreamworks','DreamWorks Animation','Shrek, Kung Fu Panda, How to Train Your Dragon and more.','','plum',13,ARRAY[521])
ON CONFLICT (slug) DO NOTHING;