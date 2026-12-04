export const SITE_NAME = "Mê Truyện Các";
export const SITE_DOMAIN = "metruyencac.vn";
export const SITE_URL = "https://metruyencac.vn";
export const SITE_BRAND_FULL = "Mê Truyện Các — Đọc Truyện Chữ Online Miễn Phí";
export const SITE_TAGLINE =
  "Kho truyện chữ chọn lọc cập nhật liên tục: Tiên Hiệp, Huyền Huyễn, Đô Thị, Ngôn Tình, Kiếm Hiệp, Hệ Thống — giao diện đọc mượt mà trên mọi thiết bị.";

export type GenreInfo = {
  name: string;
  slug: string;
  description: string;
};

export const NOVEL_GENRES: GenreInfo[] = [
  {
    name: "Tiên Hiệp",
    slug: "tien-hiep",
    description: "Tu chân cầu đạo, phi thăng cửu thiên, kiếm trảm tinh hà.",
  },
  {
    name: "Huyền Huyễn",
    slug: "huyen-huyen",
    description: "Thế giới dị giới huyền ảo, vạn tộc tranh phong, huyết mạch thần ma.",
  },
  {
    name: "Đô Thị",
    slug: "do-thi",
    description: "Cuộc sống hiện đại, thương trường, dị năng và cao võ đô thị.",
  },
  {
    name: "Ngôn Tình",
    slug: "ngon-tinh",
    description: "Chuyện tình lãng mạn, sâu lắng từ thanh xuân đến trưởng thành.",
  },
  {
    name: "Kiếm Hiệp",
    slug: "kiem-hiep",
    description: "Giang hồ hiệp khách, ân oán tình thù, tuyệt kỹ võ lâm.",
  },
  {
    name: "Hệ Thống",
    slug: "he-thong",
    description: "Nhân vật chính thức tỉnh bàn tay vàng hệ thống thăng cấp vượt bậc.",
  },
  {
    name: "Xuyên Không",
    slug: "xuyen-khong",
    description: "Vượt qua không gian và thời gian mở ra cuộc đời hoàn toàn mới.",
  },
  {
    name: "Trọng Sinh",
    slug: "trong-sinh",
    description: "Sống lại một kiếp, bù đắp tiếc nuối và xoay chuyển càn khôn.",
  },
  {
    name: "Khoa Huyễn",
    slug: "khoa-huyen",
    description: "Tương lai tinh tế, công nghệ vượt thời đại và du hành vũ trụ.",
  },
  {
    name: "Linh Dị",
    slug: "linh-di",
    description: "Những câu chuyện kỳ bí, huyền thuật dân gian và bóng đêm tâm linh.",
  },
  {
    name: "Trinh Thám",
    slug: "trinh-tham",
    description: "Suy luận sắc bén, giải mã những hồ sơ vụ án hóc búa.",
  },
  {
    name: "Võng Du",
    slug: "vong-du",
    description: "Thực tế ảo, trò chơi toàn cầu và hành trình chinh phục đỉnh cao.",
  },
  {
    name: "Dị Giới",
    slug: "di-gioi",
    description: "Phiêu lưu tại những vùng đất ma pháp, kiếm thuật và chủng tộc kỳ lạ.",
  },
  {
    name: "Chữa Lành",
    slug: "chua-lanh",
    description: "Nhẹ nhàng, ấm áp, xoa dịu tâm hồn sau những bộn bề cuộc sống.",
  },
];

export const NOVEL_STATUS_LABELS: Record<string, string> = {
  ongoing: "Đang ra",
  completed: "Hoàn thành",
  paused: "Tạm ngưng",
};
