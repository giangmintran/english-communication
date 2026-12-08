-- ============================================================================
-- Part 00: Setup collections & reset collection_items
-- Run parts in numerical order (00 -> 01.. -> 99) in Supabase SQL Editor
-- ============================================================================
BEGIN;

-- 1. Clear existing collection_items
TRUNCATE TABLE public.collection_items CASCADE;
UPDATE public.collections SET total_phrases = 0;

-- 2. Upsert collections (preserves existing metadata, inserts new collections)
INSERT INTO public.collections (id, title, slug, description, category, icon_name, image_url, total_phrases, order_index)
VALUES
  ('col-greetings', 'Greetings & Introductions', 'greetings-introductions', 'Chào hỏi, giới thiệu bản thân và bắt đầu cuộc trò chuyện.', 'Daily Life', 'Hand', 'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=800&h=500&q=80', 0, 1),
  ('col-small-talk', 'Small Talk', 'small-talk', 'Trò chuyện xã giao về thời tiết, sở thích, cuối tuần.', 'Daily Life', 'MessageCircle', 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&h=500&q=80', 0, 2),
  ('col-family-friends', 'Family & Friends', 'family-friends', 'Nói về gia đình, bạn bè và các mối quan hệ.', 'Daily Life', 'Users', 'https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=800&h=500&q=80', 175, 3),
  ('col-food-dining', 'Food & Dining', 'food-dining', 'Gọi món, đặt bàn, thanh toán tại nhà hàng và quán cà phê.', 'Daily Life', 'Utensils', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&h=500&q=80', 88, 4),
  ('col-shopping', 'Shopping', 'shopping', 'Hỏi giá, thử đồ, mặc cả và đổi trả hàng.', 'Daily Life', 'ShoppingBag', 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&h=500&q=80', 87, 5),
  ('col-travel', 'Travel & Directions', 'travel-directions', 'Hỏi đường, đi lại, sân bay, ga tàu và phương tiện công cộng.', 'Travel', 'Plane', 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&h=500&q=80', 87, 6),
  ('col-hotel', 'Hotel & Accommodation', 'hotel-accommodation', 'Đặt phòng, nhận phòng, yêu cầu dịch vụ và phản hồi sự cố.', 'Travel', 'Building2', 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&h=500&q=80', 0, 7),
  ('col-work', 'Workplace Communication', 'workplace-communication', 'Họp hành, email, báo cáo và trao đổi với đồng nghiệp.', 'Work', 'Briefcase', 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=800&h=500&q=80', 87, 8),
  ('col-interview', 'Job Interview', 'job-interview', 'Câu hỏi phỏng vấn thường gặp và cách trả lời ấn tượng.', 'Work', 'UserCheck', 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=800&h=500&q=80', 0, 9),
  ('col-phone', 'Phone & Online Calls', 'phone-online-calls', 'Gọi điện, họp trực tuyến, để lại lời nhắn.', 'Work', 'Phone', 'https://images.unsplash.com/photo-1423666639041-f56000c27a9a?auto=format&fit=crop&w=800&h=500&q=80', 0, 10),
  ('col-health', 'Health & Emergencies', 'health-emergencies', 'Đi khám bác sĩ, mua thuốc và xử lý tình huống khẩn cấp.', 'Health', 'Stethoscope', 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&h=500&q=80', 87, 11),
  ('col-education', 'School & Study', 'school-study', 'Giao tiếp ở trường lớp, thảo luận nhóm và hỏi giảng viên.', 'Education', 'GraduationCap', 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&h=500&q=80', 87, 13),
  ('col-hobbies', 'Hobbies & Entertainment', 'hobbies-entertainment', 'Nói về phim ảnh, âm nhạc, thể thao và sở thích cá nhân.', 'Lifestyle', 'Music', 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&h=500&q=80', 87, 14),
  ('col-feelings', 'Feelings & Opinions', 'feelings-opinions', 'Bày tỏ cảm xúc, đồng ý, phản đối và đưa ra ý kiến lịch sự.', 'Lifestyle', 'Smile', 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&h=500&q=80', 0, 15),
  ('col-apologies', 'Apologies & Thanks', 'apologies-thanks', 'Xin lỗi, cảm ơn, nhờ vả và từ chối một cách khéo léo.', 'Daily Life', 'Heart', 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=800&h=500&q=80', 0, 16),
  ('col-animals-pets', 'Animals & Pets', 'animals-pets', 'Từ vựng về động vật, thú cưng và thế giới tự nhiên (A1–B2).', 'Nature & Life', 'Sun', 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=800&h=500&q=80', 87, 17),
  ('col-books-reading', 'Books & Reading', 'books-reading', 'Từ vựng và cụm từ về sách, đọc hiểu và văn học (A1–B2).', 'Lifestyle', 'BookOpen', 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&h=500&q=80', 87, 18),
  ('col-childhood-memories', 'Childhood & Memories', 'childhood-memories', 'Từ vựng miêu tả tuổi thơ, kỷ niệm và trải nghiệm quá khứ (A1–B2).', 'Lifestyle', 'Sun', 'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=800&h=500&q=80', 87, 19),
  ('col-cities-hometowns', 'Cities & Hometowns', 'cities-hometowns', 'Từ vựng về đô thị, quê hương, địa điểm và đời sống thành thị (A1–B2).', 'Travel', 'Plane', 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=800&h=500&q=80', 88, 20),
  ('col-clothes-fashion', 'Clothes & Fashion', 'clothes-fashion', 'Từ vựng về trang phục, phụ kiện và phong cách thời trang (A1–B2).', 'Lifestyle', 'ShoppingBag', 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&h=500&q=80', 87, 21),
  ('col-culture-traditions', 'Culture & Traditions', 'culture-traditions', 'Từ vựng về văn hóa, phong tục tập quán và truyền thống (A1–B2).', 'Lifestyle', 'BookOpen', 'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=800&h=500&q=80', 87, 22),
  ('col-daily-routines', 'Daily Routines', 'daily-routines', 'Từ vựng và cụm từ về sinh hoạt, thói quen hằng ngày (A1–B2).', 'Daily Life', 'Sun', 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=800&h=500&q=80', 87, 23),
  ('col-holidays-celebrations', 'Holidays & Celebrations', 'holidays-celebrations', 'Từ vựng về các dịp lễ, kỷ niệm và sự kiện đặc biệt (A1–B2).', 'Lifestyle', 'Sun', 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&h=500&q=80', 87, 24),
  ('col-home-housing', 'Home & Housing', 'home-housing', 'Từ vựng về nhà cửa, nội thất, thuê nhà và không gian sống (A1–B2).', 'Daily Life', 'BookOpen', 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=800&h=500&q=80', 88, 25),
  ('col-love-relationships', 'Love & Relationships', 'love-relationships', 'Từ vựng về tình yêu, hẹn hò và các mối quan hệ gắn kết (A1–B2).', 'Lifestyle', 'MessageCircle', 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&h=500&q=80', 87, 26),
  ('col-money-banking', 'Money & Banking', 'money-banking', 'Từ vựng tài chính cá nhân, ngân hàng và chi tiêu (A1–B2).', 'Finance', 'Briefcase', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=800&h=500&q=80', 85, 27),
  ('col-movies-tv', 'Movies & TV', 'movies-tv', 'Từ vựng về điện ảnh, truyền hình và đánh giá phim (A1–B2).', 'Lifestyle', 'MessageSquare', 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&h=500&q=80', 87, 28),
  ('col-music', 'Music', 'music', 'Từ vựng về âm nhạc, nhạc cụ, thể loại và biểu diễn (A1–B2).', 'Lifestyle', 'BookOpen', 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&h=500&q=80', 87, 29),
  ('col-nature-environment', 'Nature & Environment', 'nature-environment', 'Từ vựng về thiên nhiên, sinh thái và bảo vệ môi trường (A1–B2).', 'Nature & Life', 'Sun', 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&h=500&q=80', 87, 30),
  ('col-news-media', 'News & Media', 'news-media', 'Từ vựng về báo chí, truyền thông và tin tức thời sự (A1–B2).', 'Society', 'MessageSquare', 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=800&h=500&q=80', 87, 31),
  ('col-social-media', 'Social Media', 'social-media', 'Từ vựng về mạng xã hội, nội dung số và tương tác trực tuyến (A1–B2).', 'Technology', 'MessageCircle', 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&h=500&q=80', 87, 32),
  ('col-sports-exercise', 'Sports & Exercise', 'sports-exercise', 'Từ vựng về thể thao, luyện tập và rèn luyện sức khỏe (A1–B2).', 'Health', 'HeartPulse', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&h=500&q=80', 87, 33),
  ('col-technology-internet', 'Technology & Internet', 'technology-internet', 'Từ vựng về công nghệ, thiết bị số, phần mềm và Internet (A1–B2).', 'Technology', 'Lightbulb', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&h=500&q=80', 87, 34),
  ('col-future-plans', 'The Future & Plans', 'the-future-and-plans', 'Từ vựng về dự định, mục tiêu, kế hoạch và tương lai (A1–B2).', 'General', 'Lightbulb', 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=800&h=500&q=80', 87, 35),
  ('col-weather-seasons', 'Weather & Seasons', 'weather-seasons', 'Từ vựng về thời tiết, khí hậu và các mùa trong năm (A1–B2).', 'Nature & Life', 'Sun', 'https://images.unsplash.com/photo-1504608524841-42fe6f032b4b?auto=format&fit=crop&w=800&h=500&q=80', 87, 36),
  ('col-english-collocations', 'English Collocations', 'english-collocations', 'Tổng hợp cụm từ kết hợp tự nhiên theo từ gốc và ngữ cảnh (A1–B2).', 'Grammar & Usage', 'Lightbulb', 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&h=500&q=80', 429, 37),
  ('col-phrasal-verbs', 'English Phrasal Verbs', 'english-phrasal-verbs', 'Cụm động từ thông dụng kèm loại từ, từ đồng nghĩa và ví dụ (A1–C1).', 'Grammar & Usage', 'BookOpen', 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&h=500&q=80', 327, 38),
  ('col-verb-forms', 'English Verb Forms', 'english-verb-forms', '1000 động từ tiếng Anh thông dụng và bất quy tắc đầy đủ các dạng chia (A1–C1).', 'Grammar & Usage', 'GraduationCap', 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&h=500&q=80', 1000, 39),
  ('col-confused-words', 'Commonly Confused Words', 'commonly-confused-words', 'Phân biệt các cặp từ dễ nhầm lẫn kèm mẹo ghi nhớ và ví dụ thực tế (A1–C1).', 'Grammar & Usage', 'Lightbulb', 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&h=500&q=80', 120, 40)
ON CONFLICT (id) DO UPDATE SET
  total_phrases = EXCLUDED.total_phrases;

COMMIT;
