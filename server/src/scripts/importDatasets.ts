import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Load environment variables from repo root and server directory
const SERVER_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(SERVER_ROOT, '..');
dotenv.config({ path: path.join(REPO_ROOT, '.env.local') });
dotenv.config({ path: path.join(REPO_ROOT, '.env') });
dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

const DATASETS_DIR = path.join(REPO_ROOT, 'datasets');
const DEFAULT_SQL_PARTS_DIR = path.join(SERVER_ROOT, 'src', 'db', 'import_datasets_parts');
const DEFAULT_SINGLE_SQL_OUT = path.join(SERVER_ROOT, 'src', 'db', 'import_datasets_collection_items.sql');
const MAX_SQL_PART_BYTES = 280 * 1024; // Keep each part well under Supabase SQL Editor size limits

export interface CollectionRecord {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  icon_name: string;
  image_url: string;
  total_phrases: number;
  order_index: number;
  isExisting?: boolean;
}

export interface CollectionItemRecord {
  id: string;
  collection_id: string;
  type: 'word' | 'phrase' | 'collocation' | 'sentence';
  english_text: string;
  phonetic_ipa: string | null;
  vietnamese_meaning: string;
  english_meaning: string | null;
  example_sentence: string | null;
  example_meaning: string | null;
  difficulty_level: string;
  audio_url: string | null;
  order_index: number;
  details: Record<string, unknown>;
}

/**
 * Existing collections in Supabase `public.collections`.
 * Existing metadata (title, description, image_url, etc.) is preserved on conflict;
 * only `total_phrases` is refreshed after import.
 */
const EXISTING_COLLECTIONS: CollectionRecord[] = [
  {
    id: 'col-greetings',
    title: 'Greetings & Introductions',
    slug: 'greetings-introductions',
    description: 'Chào hỏi, giới thiệu bản thân và bắt đầu cuộc trò chuyện.',
    category: 'Daily Life',
    icon_name: 'Hand',
    image_url: 'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 1,
    isExisting: true,
  },
  {
    id: 'col-small-talk',
    title: 'Small Talk',
    slug: 'small-talk',
    description: 'Trò chuyện xã giao về thời tiết, sở thích, cuối tuần.',
    category: 'Daily Life',
    icon_name: 'MessageCircle',
    image_url: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 2,
    isExisting: true,
  },
  {
    id: 'col-family-friends',
    title: 'Family & Friends',
    slug: 'family-friends',
    description: 'Nói về gia đình, bạn bè và các mối quan hệ.',
    category: 'Daily Life',
    icon_name: 'Users',
    image_url: 'https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 3,
    isExisting: true,
  },
  {
    id: 'col-food-dining',
    title: 'Food & Dining',
    slug: 'food-dining',
    description: 'Gọi món, đặt bàn, thanh toán tại nhà hàng và quán cà phê.',
    category: 'Daily Life',
    icon_name: 'Utensils',
    image_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 4,
    isExisting: true,
  },
  {
    id: 'col-shopping',
    title: 'Shopping',
    slug: 'shopping',
    description: 'Hỏi giá, thử đồ, mặc cả và đổi trả hàng.',
    category: 'Daily Life',
    icon_name: 'ShoppingBag',
    image_url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 5,
    isExisting: true,
  },
  {
    id: 'col-travel',
    title: 'Travel & Directions',
    slug: 'travel-directions',
    description: 'Hỏi đường, đi lại, sân bay, ga tàu và phương tiện công cộng.',
    category: 'Travel',
    icon_name: 'Plane',
    image_url: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 6,
    isExisting: true,
  },
  {
    id: 'col-hotel',
    title: 'Hotel & Accommodation',
    slug: 'hotel-accommodation',
    description: 'Đặt phòng, nhận phòng, yêu cầu dịch vụ và phản hồi sự cố.',
    category: 'Travel',
    icon_name: 'Building2',
    image_url: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 7,
    isExisting: true,
  },
  {
    id: 'col-work',
    title: 'Workplace Communication',
    slug: 'workplace-communication',
    description: 'Họp hành, email, báo cáo và trao đổi với đồng nghiệp.',
    category: 'Work',
    icon_name: 'Briefcase',
    image_url: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 8,
    isExisting: true,
  },
  {
    id: 'col-interview',
    title: 'Job Interview',
    slug: 'job-interview',
    description: 'Câu hỏi phỏng vấn thường gặp và cách trả lời ấn tượng.',
    category: 'Work',
    icon_name: 'UserCheck',
    image_url: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 9,
    isExisting: true,
  },
  {
    id: 'col-phone',
    title: 'Phone & Online Calls',
    slug: 'phone-online-calls',
    description: 'Gọi điện, họp trực tuyến, để lại lời nhắn.',
    category: 'Work',
    icon_name: 'Phone',
    image_url: 'https://images.unsplash.com/photo-1423666639041-f56000c27a9a?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 10,
    isExisting: true,
  },
  {
    id: 'col-health',
    title: 'Health & Emergencies',
    slug: 'health-emergencies',
    description: 'Đi khám bác sĩ, mua thuốc và xử lý tình huống khẩn cấp.',
    category: 'Health',
    icon_name: 'Stethoscope',
    image_url: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 11,
    isExisting: true,
  },
  {
    id: 'col-education',
    title: 'School & Study',
    slug: 'school-study',
    description: 'Giao tiếp ở trường lớp, thảo luận nhóm và hỏi giảng viên.',
    category: 'Education',
    icon_name: 'GraduationCap',
    image_url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 13,
    isExisting: true,
  },
  {
    id: 'col-hobbies',
    title: 'Hobbies & Entertainment',
    slug: 'hobbies-entertainment',
    description: 'Nói về phim ảnh, âm nhạc, thể thao và sở thích cá nhân.',
    category: 'Lifestyle',
    icon_name: 'Music',
    image_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 14,
    isExisting: true,
  },
  {
    id: 'col-feelings',
    title: 'Feelings & Opinions',
    slug: 'feelings-opinions',
    description: 'Bày tỏ cảm xúc, đồng ý, phản đối và đưa ra ý kiến lịch sự.',
    category: 'Lifestyle',
    icon_name: 'Smile',
    image_url: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 15,
    isExisting: true,
  },
  {
    id: 'col-apologies',
    title: 'Apologies & Thanks',
    slug: 'apologies-thanks',
    description: 'Xin lỗi, cảm ơn, nhờ vả và từ chối một cách khéo léo.',
    category: 'Daily Life',
    icon_name: 'Heart',
    image_url: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 16,
    isExisting: true,
  },
];

/**
 * New collections created for unmatched topics in `english-vocabulary-by-topic.csv`
 * and the 4 specialized grammar/usage CSV datasets.
 */
const NEW_COLLECTIONS: CollectionRecord[] = [
  {
    id: 'col-animals-pets',
    title: 'Animals & Pets',
    slug: 'animals-pets',
    description: 'Từ vựng về động vật, thú cưng và thế giới tự nhiên (A1–B2).',
    category: 'Nature & Life',
    icon_name: 'Sun',
    image_url: 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 17,
  },
  {
    id: 'col-books-reading',
    title: 'Books & Reading',
    slug: 'books-reading',
    description: 'Từ vựng và cụm từ về sách, đọc hiểu và văn học (A1–B2).',
    category: 'Lifestyle',
    icon_name: 'BookOpen',
    image_url: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 18,
  },
  {
    id: 'col-childhood-memories',
    title: 'Childhood & Memories',
    slug: 'childhood-memories',
    description: 'Từ vựng miêu tả tuổi thơ, kỷ niệm và trải nghiệm quá khứ (A1–B2).',
    category: 'Lifestyle',
    icon_name: 'Sun',
    image_url: 'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 19,
  },
  {
    id: 'col-cities-hometowns',
    title: 'Cities & Hometowns',
    slug: 'cities-hometowns',
    description: 'Từ vựng về đô thị, quê hương, địa điểm và đời sống thành thị (A1–B2).',
    category: 'Travel',
    icon_name: 'Plane',
    image_url: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 20,
  },
  {
    id: 'col-clothes-fashion',
    title: 'Clothes & Fashion',
    slug: 'clothes-fashion',
    description: 'Từ vựng về trang phục, phụ kiện và phong cách thời trang (A1–B2).',
    category: 'Lifestyle',
    icon_name: 'ShoppingBag',
    image_url: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 21,
  },
  {
    id: 'col-culture-traditions',
    title: 'Culture & Traditions',
    slug: 'culture-traditions',
    description: 'Từ vựng về văn hóa, phong tục tập quán và truyền thống (A1–B2).',
    category: 'Lifestyle',
    icon_name: 'BookOpen',
    image_url: 'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 22,
  },
  {
    id: 'col-daily-routines',
    title: 'Daily Routines',
    slug: 'daily-routines',
    description: 'Từ vựng và cụm từ về sinh hoạt, thói quen hằng ngày (A1–B2).',
    category: 'Daily Life',
    icon_name: 'Sun',
    image_url: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 23,
  },
  {
    id: 'col-holidays-celebrations',
    title: 'Holidays & Celebrations',
    slug: 'holidays-celebrations',
    description: 'Từ vựng về các dịp lễ, kỷ niệm và sự kiện đặc biệt (A1–B2).',
    category: 'Lifestyle',
    icon_name: 'Sun',
    image_url: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 24,
  },
  {
    id: 'col-home-housing',
    title: 'Home & Housing',
    slug: 'home-housing',
    description: 'Từ vựng về nhà cửa, nội thất, thuê nhà và không gian sống (A1–B2).',
    category: 'Daily Life',
    icon_name: 'BookOpen',
    image_url: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 25,
  },
  {
    id: 'col-love-relationships',
    title: 'Love & Relationships',
    slug: 'love-relationships',
    description: 'Từ vựng về tình yêu, hẹn hò và các mối quan hệ gắn kết (A1–B2).',
    category: 'Lifestyle',
    icon_name: 'MessageCircle',
    image_url: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 26,
  },
  {
    id: 'col-money-banking',
    title: 'Money & Banking',
    slug: 'money-banking',
    description: 'Từ vựng tài chính cá nhân, ngân hàng và chi tiêu (A1–B2).',
    category: 'Finance',
    icon_name: 'Briefcase',
    image_url: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 27,
  },
  {
    id: 'col-movies-tv',
    title: 'Movies & TV',
    slug: 'movies-tv',
    description: 'Từ vựng về điện ảnh, truyền hình và đánh giá phim (A1–B2).',
    category: 'Lifestyle',
    icon_name: 'MessageSquare',
    image_url: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 28,
  },
  {
    id: 'col-music',
    title: 'Music',
    slug: 'music',
    description: 'Từ vựng về âm nhạc, nhạc cụ, thể loại và biểu diễn (A1–B2).',
    category: 'Lifestyle',
    icon_name: 'BookOpen',
    image_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 29,
  },
  {
    id: 'col-nature-environment',
    title: 'Nature & Environment',
    slug: 'nature-environment',
    description: 'Từ vựng về thiên nhiên, sinh thái và bảo vệ môi trường (A1–B2).',
    category: 'Nature & Life',
    icon_name: 'Sun',
    image_url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 30,
  },
  {
    id: 'col-news-media',
    title: 'News & Media',
    slug: 'news-media',
    description: 'Từ vựng về báo chí, truyền thông và tin tức thời sự (A1–B2).',
    category: 'Society',
    icon_name: 'MessageSquare',
    image_url: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 31,
  },
  {
    id: 'col-social-media',
    title: 'Social Media',
    slug: 'social-media',
    description: 'Từ vựng về mạng xã hội, nội dung số và tương tác trực tuyến (A1–B2).',
    category: 'Technology',
    icon_name: 'MessageCircle',
    image_url: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 32,
  },
  {
    id: 'col-sports-exercise',
    title: 'Sports & Exercise',
    slug: 'sports-exercise',
    description: 'Từ vựng về thể thao, luyện tập và rèn luyện sức khỏe (A1–B2).',
    category: 'Health',
    icon_name: 'HeartPulse',
    image_url: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 33,
  },
  {
    id: 'col-technology-internet',
    title: 'Technology & Internet',
    slug: 'technology-internet',
    description: 'Từ vựng về công nghệ, thiết bị số, phần mềm và Internet (A1–B2).',
    category: 'Technology',
    icon_name: 'Lightbulb',
    image_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 34,
  },
  {
    id: 'col-future-plans',
    title: 'The Future & Plans',
    slug: 'the-future-and-plans',
    description: 'Từ vựng về dự định, mục tiêu, kế hoạch và tương lai (A1–B2).',
    category: 'General',
    icon_name: 'Lightbulb',
    image_url: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 35,
  },
  {
    id: 'col-weather-seasons',
    title: 'Weather & Seasons',
    slug: 'weather-seasons',
    description: 'Từ vựng về thời tiết, khí hậu và các mùa trong năm (A1–B2).',
    category: 'Nature & Life',
    icon_name: 'Sun',
    image_url: 'https://images.unsplash.com/photo-1504608524841-42fe6f032b4b?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 36,
  },
  {
    id: 'col-english-collocations',
    title: 'English Collocations',
    slug: 'english-collocations',
    description: 'Tổng hợp cụm từ kết hợp tự nhiên theo từ gốc và ngữ cảnh (A1–B2).',
    category: 'Grammar & Usage',
    icon_name: 'Lightbulb',
    image_url: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 37,
  },
  {
    id: 'col-phrasal-verbs',
    title: 'English Phrasal Verbs',
    slug: 'english-phrasal-verbs',
    description: 'Cụm động từ thông dụng kèm loại từ, từ đồng nghĩa và ví dụ (A1–C1).',
    category: 'Grammar & Usage',
    icon_name: 'BookOpen',
    image_url: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 38,
  },
  {
    id: 'col-verb-forms',
    title: 'English Verb Forms',
    slug: 'english-verb-forms',
    description: '1000 động từ tiếng Anh thông dụng và bất quy tắc đầy đủ các dạng chia (A1–C1).',
    category: 'Grammar & Usage',
    icon_name: 'GraduationCap',
    image_url: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 39,
  },
  {
    id: 'col-confused-words',
    title: 'Commonly Confused Words',
    slug: 'commonly-confused-words',
    description: 'Phân biệt các cặp từ dễ nhầm lẫn kèm mẹo ghi nhớ và ví dụ thực tế (A1–C1).',
    category: 'Grammar & Usage',
    icon_name: 'Lightbulb',
    image_url: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&h=500&q=80',
    total_phrases: 0,
    order_index: 40,
  },
];

const TOPIC_TO_COLLECTION_ID: Record<string, string> = {
  // Existing collections
  'Family': 'col-family-friends',
  'Friends and friendship': 'col-family-friends',
  'Food and drink': 'col-food-dining',
  'Shopping': 'col-shopping',
  'Travel and holidays': 'col-travel',
  'Work and jobs': 'col-work',
  'Health and the body': 'col-health',
  'School and education': 'col-education',
  'Hobbies and free time': 'col-hobbies',
  // New topic collections
  'Animals and pets': 'col-animals-pets',
  'Books and reading': 'col-books-reading',
  'Childhood and memories': 'col-childhood-memories',
  'Cities and hometowns': 'col-cities-hometowns',
  'Clothes and fashion': 'col-clothes-fashion',
  'Culture and traditions': 'col-culture-traditions',
  'Daily routines': 'col-daily-routines',
  'Holidays and celebrations': 'col-holidays-celebrations',
  'Home and housing': 'col-home-housing',
  'Love and relationships': 'col-love-relationships',
  'Money and banking': 'col-money-banking',
  'Movies and TV': 'col-movies-tv',
  'Music': 'col-music',
  'Nature and the environment': 'col-nature-environment',
  'News and media': 'col-news-media',
  'Social media': 'col-social-media',
  'Sports and exercise': 'col-sports-exercise',
  'Technology and the internet': 'col-technology-internet',
  'The future and plans': 'col-future-plans',
  'Weather and seasons': 'col-weather-seasons',
};

/**
 * RFC-4180 compliant CSV parser supporting quoted fields, embedded newlines, and escaped double quotes.
 */
function parseCsv(content: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;

  const clean = content.charCodeAt(0) === 0xfeff ? content.slice(1) : content;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(current);
        current = '';
      } else if (ch === '\r') {
        // Ignore CR
      } else if (ch === '\n') {
        row.push(current);
        rows.push(row);
        row = [];
        current = '';
      } else {
        current += ch;
      }
    }
  }
  if (current.length > 0 || row.length > 0) {
    row.push(current);
    rows.push(row);
  }

  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  const records: Record<string, string>[] = [];

  for (let r = 1; r < rows.length; r++) {
    const values = rows[r];
    if (!values.some((v) => v.trim() !== '')) continue;
    if (values.length !== headers.length) {
      throw new Error(`Row ${r + 1} has ${values.length} columns, expected ${headers.length}`);
    }
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = values[c].trim();
    }
    records.push(obj);
  }
  return records;
}

/**
 * Deterministic UUID-formatted ID so repeated runs produce identical primary keys.
 */
function deterministicUuid(seed: string): string {
  const hash = crypto.createHash('md5').update(seed).digest('hex');
  // Set version 4 and RFC 4122 variant bits for valid UUID format
  const part3 = `4${hash.slice(13, 16)}`;
  const variantNibble = ((parseInt(hash[16], 16) & 0x3) | 0x8).toString(16);
  const part4 = `${variantNibble}${hash.slice(17, 20)}`;
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-${part3}-${part4}-${hash.slice(20, 32)}`;
}

function mapVocabularyType(partOfSpeech: string): CollectionItemRecord['type'] {
  const pos = partOfSpeech.toLowerCase();
  if (pos === 'phrase' || pos === 'phrasal verb' || pos === 'idiom' || pos === 'expression') {
    return 'phrase';
  }
  return 'word';
}

function loadDatasets(): {
  collections: CollectionRecord[];
  items: CollectionItemRecord[];
  statsByFile: Record<string, number>;
} {
  const allCollections: CollectionRecord[] = [...EXISTING_COLLECTIONS, ...NEW_COLLECTIONS].map((c) => ({
    ...c,
    total_phrases: 0,
  }));

  const collectionOrderMap = new Map<string, number>();
  const nextOrderIndex = (collectionId: string): number => {
    const current = (collectionOrderMap.get(collectionId) || 0) + 1;
    collectionOrderMap.set(collectionId, current);
    return current;
  };

  const items: CollectionItemRecord[] = [];
  const statsByFile: Record<string, number> = {};

  // 1. english-vocabulary-by-topic.csv
  {
    const fileName = 'english-vocabulary-by-topic.csv';
    const rows = parseCsv(fs.readFileSync(path.join(DATASETS_DIR, fileName), 'utf8'));
    statsByFile[fileName] = rows.length;
    rows.forEach((row, idx) => {
      const collectionId = TOPIC_TO_COLLECTION_ID[row.topic];
      if (!collectionId) {
        throw new Error(`Unmapped topic "${row.topic}" in ${fileName} row ${idx + 2}`);
      }
      items.push({
        id: deterministicUuid(`${fileName}|${collectionId}|${idx}|${row.word}`),
        collection_id: collectionId,
        type: mapVocabularyType(row.part_of_speech),
        english_text: row.word,
        phonetic_ipa: null,
        vietnamese_meaning: row.meaning,
        english_meaning: row.meaning || null,
        example_sentence: row.example || null,
        example_meaning: null,
        difficulty_level: row.level || 'A2',
        audio_url: null,
        order_index: nextOrderIndex(collectionId),
        details: {
          part_of_speech: row.part_of_speech,
          topic: row.topic,
          source_url: row.url,
          ...(row.example ? { more_examples: [{ en: row.example, vi: '' }] } : {}),
        },
      });
    });
  }

  // 2. english-collocations.csv
  {
    const fileName = 'english-collocations.csv';
    const collectionId = 'col-english-collocations';
    const rows = parseCsv(fs.readFileSync(path.join(DATASETS_DIR, fileName), 'utf8'));
    statsByFile[fileName] = rows.length;
    rows.forEach((row, idx) => {
      items.push({
        id: deterministicUuid(`${fileName}|${collectionId}|${idx}|${row.collocation}`),
        collection_id: collectionId,
        type: 'collocation',
        english_text: row.collocation,
        phonetic_ipa: null,
        vietnamese_meaning: row.meaning,
        english_meaning: row.meaning || null,
        example_sentence: row.example || null,
        example_meaning: null,
        difficulty_level: row.level || 'B1',
        audio_url: null,
        order_index: nextOrderIndex(collectionId),
        details: {
          part_of_speech: row.kind,
          usage_note: `Headword: ${row.headword} (${row.kind}) • Group: ${row.group}`,
          headword: row.headword,
          group: row.group,
          source_url: row.url,
          ...(row.example ? { more_examples: [{ en: row.example, vi: '' }] } : {}),
        },
      });
    });
  }

  // 3. english-phrasal-verbs.csv
  {
    const fileName = 'english-phrasal-verbs.csv';
    const collectionId = 'col-phrasal-verbs';
    const rows = parseCsv(fs.readFileSync(path.join(DATASETS_DIR, fileName), 'utf8'));
    statsByFile[fileName] = rows.length;
    rows.forEach((row, idx) => {
      const synonyms = row.synonyms
        ? row.synonyms
            .split(';')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      items.push({
        id: deterministicUuid(`${fileName}|${collectionId}|${idx}|${row.phrasal_verb}`),
        collection_id: collectionId,
        type: 'phrase',
        english_text: row.phrasal_verb,
        phonetic_ipa: null,
        vietnamese_meaning: row.meaning,
        english_meaning: row.meaning || null,
        example_sentence: row.example || null,
        example_meaning: null,
        difficulty_level: row.level || 'B1',
        audio_url: null,
        order_index: nextOrderIndex(collectionId),
        details: {
          part_of_speech: 'phrasal verb',
          usage_note: `Grammar type: ${row.type}`,
          ...(synonyms.length > 0 ? { synonyms } : {}),
          source_url: row.url,
          ...(row.example ? { more_examples: [{ en: row.example, vi: '' }] } : {}),
        },
      });
    });
  }

  // 4. english-verb-forms.csv
  {
    const fileName = 'english-verb-forms.csv';
    const collectionId = 'col-verb-forms';
    const rows = parseCsv(fs.readFileSync(path.join(DATASETS_DIR, fileName), 'utf8'));
    statsByFile[fileName] = rows.length;
    rows.forEach((row, idx) => {
      items.push({
        id: deterministicUuid(`${fileName}|${collectionId}|${idx}|${row.verb}`),
        collection_id: collectionId,
        type: 'word',
        english_text: row.verb,
        phonetic_ipa: null,
        vietnamese_meaning: row.meaning,
        english_meaning: row.meaning || null,
        example_sentence: null,
        example_meaning: null,
        difficulty_level: row.level || 'B1',
        audio_url: null,
        order_index: nextOrderIndex(collectionId),
        details: {
          part_of_speech: 'verb',
          usage_note: `3rd person: ${row.third_person} | Past simple: ${row.past_simple} | Past participle: ${row.past_participle} | -ing: ${row.ing_form} | Irregular: ${row.irregular}`,
          verb_forms: {
            third_person: row.third_person,
            past_simple: row.past_simple,
            past_participle: row.past_participle,
            ing_form: row.ing_form,
            irregular: row.irregular.toLowerCase() === 'yes',
          },
          source_url: row.url,
        },
      });
    });
  }

  // 5. commonly-confused-english-words.csv
  {
    const fileName = 'commonly-confused-english-words.csv';
    const collectionId = 'col-confused-words';
    const rows = parseCsv(fs.readFileSync(path.join(DATASETS_DIR, fileName), 'utf8'));
    statsByFile[fileName] = rows.length;
    rows.forEach((row, idx) => {
      items.push({
        id: deterministicUuid(`${fileName}|${collectionId}|${idx}|${row.word}`),
        collection_id: collectionId,
        type: 'word',
        english_text: row.word,
        phonetic_ipa: null,
        vietnamese_meaning: row.meaning,
        english_meaning: row.meaning || null,
        example_sentence: row.example || null,
        example_meaning: null,
        difficulty_level: row.level || 'B1',
        audio_url: null,
        order_index: nextOrderIndex(collectionId),
        details: {
          part_of_speech: row.part_of_speech,
          usage_note: `Pair (${row.pair}): ${row.tip}`,
          pair: row.pair,
          source_url: row.url,
          ...(row.example ? { more_examples: [{ en: row.example, vi: '' }] } : {}),
        },
      });
    });
  }

  // Enrich with phonetic_ipa, vietnamese_meaning, english_meaning from collection_items_rows.csv if available
  const enrichedCsvPath = path.join(DATASETS_DIR, 'collection_items_rows.csv');
  if (fs.existsSync(enrichedCsvPath)) {
    const enrichedRows = parseCsv(fs.readFileSync(enrichedCsvPath, 'utf8'));
    const enrichedMap = new Map(enrichedRows.map((r) => [r.id, r]));
    for (const item of items) {
      const match = enrichedMap.get(item.id);
      if (match) {
        if (match.phonetic_ipa) item.phonetic_ipa = match.phonetic_ipa;
        if (match.vietnamese_meaning) item.vietnamese_meaning = match.vietnamese_meaning;
        if (match.english_meaning) item.english_meaning = match.english_meaning;
      }
    }
  }

  // Update total_phrases per collection
  for (const col of allCollections) {
    col.total_phrases = collectionOrderMap.get(col.id) || 0;
  }

  return { collections: allCollections, items, statsByFile };
}

function sqlLiteral(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return String(value);
  return `'${value.replace(/'/g, "''")}'`;
}

function sqlJsonb(obj: Record<string, unknown>): string {
  return `'${JSON.stringify(obj).replace(/'/g, "''")}'::jsonb`;
}

function buildCollectionsUpsertSql(collections: CollectionRecord[], keepExisting: boolean): string {
  const lines: string[] = [];

  if (!keepExisting) {
    lines.push('-- 1. Clear existing collection_items');
    lines.push('TRUNCATE TABLE public.collection_items CASCADE;');
    lines.push('UPDATE public.collections SET total_phrases = 0;');
    lines.push('');
  }

  lines.push('-- 2. Upsert collections (preserves existing metadata, inserts new collections)');
  lines.push(
    'INSERT INTO public.collections (id, title, slug, description, category, icon_name, image_url, total_phrases, order_index)'
  );
  lines.push('VALUES');
  lines.push(
    collections
      .map(
        (c) =>
          `  (${sqlLiteral(c.id)}, ${sqlLiteral(c.title)}, ${sqlLiteral(c.slug)}, ${sqlLiteral(
            c.description
          )}, ${sqlLiteral(c.category)}, ${sqlLiteral(c.icon_name)}, ${sqlLiteral(c.image_url)}, ${
            c.total_phrases
          }, ${c.order_index})`
      )
      .join(',\n')
  );
  lines.push('ON CONFLICT (id) DO UPDATE SET');
  lines.push('  total_phrases = EXCLUDED.total_phrases;');

  return lines.join('\n');
}

function buildItemsInsertSql(batch: CollectionItemRecord[], commentLabel?: string): string {
  const lines: string[] = [];
  if (commentLabel) lines.push(commentLabel);
  lines.push(
    'INSERT INTO public.collection_items (id, collection_id, type, english_text, phonetic_ipa, vietnamese_meaning, english_meaning, example_sentence, example_meaning, difficulty_level, audio_url, order_index, details)'
  );
  lines.push('VALUES');
  lines.push(
    batch
      .map(
        (item) =>
          `  (${sqlLiteral(item.id)}, ${sqlLiteral(item.collection_id)}, ${sqlLiteral(
            item.type
          )}, ${sqlLiteral(item.english_text)}, ${sqlLiteral(item.phonetic_ipa)}, ${sqlLiteral(
            item.vietnamese_meaning
          )}, ${sqlLiteral(item.english_meaning)}, ${sqlLiteral(item.example_sentence)}, ${sqlLiteral(
            item.example_meaning
          )}, ${sqlLiteral(item.difficulty_level)}, ${sqlLiteral(item.audio_url)}, ${
            item.order_index
          }, ${sqlJsonb(item.details)})`
      )
      .join(',\n')
  );
  lines.push('ON CONFLICT (id) DO UPDATE SET');
  lines.push('  collection_id = EXCLUDED.collection_id,');
  lines.push('  type = EXCLUDED.type,');
  lines.push('  english_text = EXCLUDED.english_text,');
  lines.push('  phonetic_ipa = EXCLUDED.phonetic_ipa,');
  lines.push('  vietnamese_meaning = EXCLUDED.vietnamese_meaning,');
  lines.push('  english_meaning = EXCLUDED.english_meaning,');
  lines.push('  example_sentence = EXCLUDED.example_sentence,');
  lines.push('  example_meaning = EXCLUDED.example_meaning,');
  lines.push('  difficulty_level = EXCLUDED.difficulty_level,');
  lines.push('  audio_url = EXCLUDED.audio_url,');
  lines.push('  order_index = EXCLUDED.order_index,');
  lines.push('  details = EXCLUDED.details;');
  return lines.join('\n');
}

function generateSingleSqlFile(
  collections: CollectionRecord[],
  items: CollectionItemRecord[],
  outPath: string,
  keepExisting: boolean
): void {
  const lines: string[] = [
    '-- ============================================================================',
    '-- Auto-generated by server/src/scripts/importDatasets.ts',
    `-- Total collections: ${collections.length} | Total collection_items: ${items.length}`,
    '-- Run via psql (file may exceed Supabase Web SQL Editor size limit)',
    '-- ============================================================================',
    '',
    'BEGIN;',
    '',
    buildCollectionsUpsertSql(collections, keepExisting),
    '',
    '-- 3. Insert collection_items in batches',
  ];

  const BATCH_SIZE = 300;
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    lines.push(
      buildItemsInsertSql(batch, `-- Batch ${Math.floor(i / BATCH_SIZE) + 1} (${i + 1}..${i + batch.length})`)
    );
    lines.push('');
  }

  lines.push('-- 4. Sync total_phrases counts');
  lines.push(
    'UPDATE public.collections c SET total_phrases = COALESCE((SELECT COUNT(*) FROM public.collection_items ci WHERE ci.collection_id = c.id), 0);'
  );
  lines.push('');
  lines.push('COMMIT;');
  lines.push('');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
}

/**
 * Splits SQL into small part files (<= MAX_SQL_PART_BYTES each) so every file
 * can be pasted and executed directly in Supabase Dashboard > SQL Editor.
 */
function generateSplitSqlFiles(
  collections: CollectionRecord[],
  items: CollectionItemRecord[],
  partsDir: string,
  keepExisting: boolean
): Array<{ fileName: string; bytes: number; rows: number }> {
  fs.mkdirSync(partsDir, { recursive: true });
  for (const existing of fs.readdirSync(partsDir)) {
    if (existing.endsWith('.sql')) {
      fs.unlinkSync(path.join(partsDir, existing));
    }
  }

  const generated: Array<{ fileName: string; bytes: number; rows: number }> = [];

  // Part 00: setup collections (+ optional truncate)
  const setupSql = [
    '-- ============================================================================',
    '-- Part 00: Setup collections & reset collection_items',
    '-- Run parts in numerical order (00 -> 01.. -> 99) in Supabase SQL Editor',
    '-- ============================================================================',
    'BEGIN;',
    '',
    buildCollectionsUpsertSql(collections, keepExisting),
    '',
    'COMMIT;',
    '',
  ].join('\n');

  const setupFile = '00_setup_collections.sql';
  fs.writeFileSync(path.join(partsDir, setupFile), setupSql, 'utf8');
  generated.push({ fileName: setupFile, bytes: Buffer.byteLength(setupSql, 'utf8'), rows: collections.length });

  // Group items into part files respecting MAX_SQL_PART_BYTES
  let cursor = 0;
  let partNum = 1;
  const headerPrefix = 'INSERT INTO public.collection_items (id, collection_id, type, english_text, phonetic_ipa, vietnamese_meaning, english_meaning, example_sentence, example_meaning, difficulty_level, audio_url, order_index, details)\nVALUES\n';
  const footerSuffix = '\nON CONFLICT (id) DO UPDATE SET\n  collection_id = EXCLUDED.collection_id,\n  type = EXCLUDED.type,\n  english_text = EXCLUDED.english_text,\n  phonetic_ipa = EXCLUDED.phonetic_ipa,\n  vietnamese_meaning = EXCLUDED.vietnamese_meaning,\n  english_meaning = EXCLUDED.english_meaning,\n  example_sentence = EXCLUDED.example_sentence,\n  example_meaning = EXCLUDED.example_meaning,\n  difficulty_level = EXCLUDED.difficulty_level,\n  audio_url = EXCLUDED.audio_url,\n  order_index = EXCLUDED.order_index,\n  details = EXCLUDED.details;\n';

  while (cursor < items.length) {
    const startIdx = cursor;
    const partBatch: CollectionItemRecord[] = [];
    // Reserve ~1.5 KB for SQL wrapper, header comments, and conflict clause
    let estimatedBytes = Buffer.byteLength(headerPrefix + footerSuffix, 'utf8') + 512;

    while (cursor < items.length) {
      const item = items[cursor];
      const rowSql = `  (${sqlLiteral(item.id)}, ${sqlLiteral(item.collection_id)}, ${sqlLiteral(
        item.type
      )}, ${sqlLiteral(item.english_text)}, ${sqlLiteral(item.phonetic_ipa)}, ${sqlLiteral(
        item.vietnamese_meaning
      )}, ${sqlLiteral(item.english_meaning)}, ${sqlLiteral(item.example_sentence)}, ${sqlLiteral(
        item.example_meaning
      )}, ${sqlLiteral(item.difficulty_level)}, ${sqlLiteral(item.audio_url)}, ${
        item.order_index
      }, ${sqlJsonb(item.details)})`;
      const rowBytes = Buffer.byteLength(rowSql, 'utf8') + 2;

      if (partBatch.length > 0 && estimatedBytes + rowBytes > MAX_SQL_PART_BYTES) {
        break;
      }
      partBatch.push(item);
      estimatedBytes += rowBytes;
      cursor++;
    }

    const paddedNum = String(partNum).padStart(2, '0');
    const fileName = `${paddedNum}_items_${startIdx + 1}_to_${cursor}.sql`;
    const partContent = [
      '-- ============================================================================',
      `-- Part ${paddedNum}: collection_items (${startIdx + 1}..${cursor} of ${items.length})`,
      '-- ============================================================================',
      'BEGIN;',
      '',
      buildItemsInsertSql(partBatch),
      '',
      'COMMIT;',
      '',
    ].join('\n');

    fs.writeFileSync(path.join(partsDir, fileName), partContent, 'utf8');
    generated.push({
      fileName,
      bytes: Buffer.byteLength(partContent, 'utf8'),
      rows: partBatch.length,
    });
    partNum++;
  }

  // Final part: sync counts
  const syncSql = [
    '-- ============================================================================',
    '-- Part 99: Sync total_phrases counts on public.collections',
    '-- Run this last after all item parts finish',
    '-- ============================================================================',
    'UPDATE public.collections c',
    'SET total_phrases = COALESCE((',
    '  SELECT COUNT(*) FROM public.collection_items ci WHERE ci.collection_id = c.id',
    '), 0);',
    '',
    'SELECT id, title, total_phrases FROM public.collections ORDER BY order_index;',
    '',
  ].join('\n');

  const syncFile = '99_sync_counts.sql';
  fs.writeFileSync(path.join(partsDir, syncFile), syncSql, 'utf8');
  generated.push({ fileName: syncFile, bytes: Buffer.byteLength(syncSql, 'utf8'), rows: 0 });

  return generated;
}

async function importViaSupabase(
  client: SupabaseClient,
  collections: CollectionRecord[],
  items: CollectionItemRecord[],
  keepExisting: boolean
): Promise<void> {
  if (!keepExisting) {
    console.log('Clearing existing collection_items...');
    const { error: deleteErr } = await client.from('collection_items').delete().neq('id', '');
    if (deleteErr) {
      throw new Error(`Failed to clear collection_items: ${deleteErr.message}`);
    }
  }

  // Insert new collections (and keep existing metadata untouched)
  const existingIds = new Set(EXISTING_COLLECTIONS.map((c) => c.id));
  const newCollections = collections.filter((c) => !existingIds.has(c.id));

  if (newCollections.length > 0) {
    console.log(`Upserting ${newCollections.length} new collections...`);
    const payload = newCollections.map(({ isExisting: _isExisting, ...rest }) => rest);
    const { error: colErr } = await client.from('collections').upsert(payload, { onConflict: 'id' });
    if (colErr) {
      throw new Error(`Failed to upsert new collections: ${colErr.message}`);
    }
  }

  // Insert/upsert collection_items in batches
  const BATCH_SIZE = 500;
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    const { error: itemErr } = await client
      .from('collection_items')
      .upsert(batch, { onConflict: 'id' });
    if (itemErr) {
      throw new Error(
        `Failed to upsert collection_items batch ${Math.floor(i / BATCH_SIZE) + 1}: ${itemErr.message}`
      );
    }
    console.log(`  Imported ${Math.min(i + BATCH_SIZE, items.length)} / ${items.length} items`);
  }

  // Update total_phrases for all collections based on live counts
  console.log('Syncing total_phrases on collections...');
  for (const col of collections) {
    const { count, error: countErr } = await client
      .from('collection_items')
      .select('*', { count: 'exact', head: true })
      .eq('collection_id', col.id);

    if (countErr) {
      throw new Error(`Failed to count items for ${col.id}: ${countErr.message}`);
    }

    const { error: updateErr } = await client
      .from('collections')
      .update({ total_phrases: count ?? 0 })
      .eq('id', col.id);

    if (updateErr) {
      throw new Error(`Failed to update total_phrases for ${col.id}: ${updateErr.message}`);
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const sqlOnly = args.includes('--sql-only') || args.includes('--generate-sql');
  const singleSql = args.includes('--single-sql');
  const dryRun = args.includes('--dry-run');
  const keepExisting = args.includes('--keep-existing');
  const sqlOutArg = args.find((a) => a.startsWith('--sql-out='));
  const sqlPartsDirArg = args.find((a) => a.startsWith('--sql-dir='));
  const sqlOutPath = sqlOutArg
    ? path.resolve(sqlOutArg.slice('--sql-out='.length))
    : DEFAULT_SINGLE_SQL_OUT;
  const sqlPartsDir = sqlPartsDirArg
    ? path.resolve(sqlPartsDirArg.slice('--sql-dir='.length))
    : DEFAULT_SQL_PARTS_DIR;

  console.log('Parsing datasets from:', DATASETS_DIR);
  const { collections, items, statsByFile } = loadDatasets();

  console.log('\nDataset summary:');
  for (const [file, count] of Object.entries(statsByFile)) {
    console.log(`  - ${file}: ${count} rows`);
  }
  console.log(`Total collections: ${collections.length}`);
  console.log(`Total items prepared: ${items.length}`);

  const populatedCollections = collections.filter((c) => c.total_phrases > 0);
  console.log(`Populated collections (${populatedCollections.length}):`);
  for (const c of populatedCollections) {
    console.log(`  - ${c.id} (${c.title}): ${c.total_phrases}`);
  }

  if (dryRun) {
    console.log('\nDry run completed. No SQL file written and no database changes made.');
    return;
  }

  if (sqlOnly) {
    if (singleSql) {
      generateSingleSqlFile(collections, items, sqlOutPath, keepExisting);
      console.log(`\nSingle SQL import script generated at: ${sqlOutPath}`);
    } else {
      const parts = generateSplitSqlFiles(collections, items, sqlPartsDir, keepExisting);
      console.log(`\nSplit SQL import files generated in: ${sqlPartsDir}`);
      for (const p of parts) {
        console.log(`  - ${p.fileName} (${(p.bytes / 1024).toFixed(1)} KB, ${p.rows} rows)`);
      }
    }
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';

  if (!supabaseUrl || !serviceKey) {
    console.error(
      '\nError: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) are required for direct DB import.'
    );
    console.error(
      'Either add SUPABASE_SERVICE_ROLE_KEY to server/.env and re-run, or generate the SQL file with --sql-only and run it in Supabase SQL Editor.'
    );
    process.exitCode = 1;
    return;
  }

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  await importViaSupabase(adminClient, collections, items, keepExisting);
  console.log('\nDatabase import completed successfully!');
}

main().catch((err) => {
  console.error('\nImport failed:', err);
  process.exitCode = 1;
});
