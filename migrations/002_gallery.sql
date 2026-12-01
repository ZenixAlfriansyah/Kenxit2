-- Galeri produk: maks. 4 gambar tambahan. Aman dijalankan berulang, data lama tidak berubah.
alter table public.products add column if not exists gallery_images text[] not null default '{}';
alter table public.products drop constraint if exists gallery_max4;
alter table public.products add constraint gallery_max4 check (coalesce(array_length(gallery_images,1),0) <= 4);
