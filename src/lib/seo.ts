export const SITE_NAME = "Mê Truyện Các";
export const SITE_ALT_NAMES = ["MeTruyenCac", "Mê Truyện Chữ", "Đọc Truyện Chữ Online"];
export const DEFAULT_SITE_URL =
  (typeof process !== "undefined" && (process.env?.SITE_URL || process.env?.VITE_SITE_URL)) ||
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SITE_URL) ||
  "https://me-truyen-cac.workers.dev";

export const SITE_URL = DEFAULT_SITE_URL.replace(/\/+$/, "");
export const SITE_DOMAIN = SITE_URL.replace(/^https?:\/\//, "");
export const SITE_BRAND_FULL = "Mê Truyện Các — Đọc Truyện Chữ Online Miễn Phí Mới Nhất";
export const SITE_TAGLINE =
  "Đọc truyện chữ online miễn phí cập nhật nhanh nhất tại Mê Truyện Các: kho truyện Tiên Hiệp, Huyền Huyễn, Đô Thị, Ngôn Tình, Kiếm Hiệp, Hệ Thống chọn lọc và truyện Full hoàn thành.";

export function resolveOrigin(requestUrl?: string): string {
  const configured =
    (typeof process !== "undefined" && (process.env?.SITE_URL || process.env?.VITE_SITE_URL)) ||
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_SITE_URL);
  if (configured) return configured.replace(/\/+$/, "");
  if (requestUrl) {
    try {
      const u = new URL(requestUrl);
      return `${u.protocol}//${u.host}`;
    } catch {
      // ignore
    }
  }
  return SITE_URL;
}

export function xmlEscape(input: string): string {
  return (input || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export type GenreInfo = {
  name: string;
  slug: string;
  description: string;
  seoIntro: string;
  keywords: string[];
};

export const NOVEL_GENRES: GenreInfo[] = [
  {
    name: "Tiên Hiệp",
    slug: "tien-hiep",
    description: "Tu chân cầu đạo, phi thăng cửu thiên, kiếm trảm tinh hà.",
    seoIntro:
      "Tuyển tập truyện Tiên Hiệp chữ đặc sắc nhất: hành trình tu luyện từ phàm nhân Luyện Khí, Trúc Cơ, Kim Đan, Nguyên Anh đến Độ Kiếp phi thăng tiên giới, nghịch thiên cải mệnh.",
    keywords: ["truyện tiên hiệp", "tiên hiệp hay", "truyện tu tiên", "tiên hiệp hoàn thành"],
  },
  {
    name: "Huyền Huyễn",
    slug: "huyen-huyen",
    description: "Thế giới dị giới huyền ảo, vạn tộc tranh phong, huyết mạch thần ma.",
    seoIntro:
      "Kho truyện Huyền Huyễn phương Đông đồ sộ: đại lục vô biên, thiên kiêu vạn tộc tranh bá, bí cảnh cổ xưa và hệ thống tu luyện thần thông kỳ ảo.",
    keywords: ["truyện huyền huyễn", "huyền huyễn hay nhất", "dị giới đại lục", "truyện chữ huyền huyễn"],
  },
  {
    name: "Đô Thị",
    slug: "do-thi",
    description: "Cuộc sống hiện đại, thương trường, dị năng và cao võ đô thị.",
    seoIntro:
      "Đọc truyện Đô Thị hiện đại hấp dẫn: từ thương trường đấu trí, thần y tái thế, cao võ linh khí khôi phục đến đời thường gần gũi nhiều cảm xúc.",
    keywords: ["truyện đô thị", "đô thị dị năng", "cao võ đô thị", "truyện hiện đại"],
  },
  {
    name: "Ngôn Tình",
    slug: "ngon-tinh",
    description: "Chuyện tình lãng mạn, sâu lắng từ thanh xuân đến trưởng thành.",
    seoIntro:
      "Tuyển chọn truyện Ngôn Tình ngọt sủng, thanh xuân vườn trường, tổng tài hiện đại, cổ đại cung đấu và gương vỡ lại lành đầy cảm xúc.",
    keywords: ["truyện ngôn tình", "ngôn tình full", "ngôn tình hiện đại", "ngôn tình hoàn"],
  },
  {
    name: "Kiếm Hiệp",
    slug: "kiem-hiep",
    description: "Giang hồ hiệp khách, ân oán tình thù, tuyệt kỹ võ lâm.",
    seoIntro:
      "Thế giới Kiếm Hiệp hào sảng: kiếm khách độc hành, bí kíp võ công thượng thừa, ân oán phân tranh giữa chính đạo và ma giáo chốn giang hồ.",
    keywords: ["truyện kiếm hiệp", "kiếm hiệp hay", "võ hiệp giang hồ", "tiểu thuyết kiếm hiệp"],
  },
  {
    name: "Hệ Thống",
    slug: "he-thong",
    description: "Nhân vật chính thức tỉnh bàn tay vàng hệ thống thăng cấp vượt bậc.",
    seoIntro:
      "Tổng hợp truyện Hệ Thống sảng văn cuốn hút: điểm danh nhận thưởng, hoàn thành nhiệm vụ thăng cấp thần tốc, mở khoá kỹ năng bá đạo.",
    keywords: ["truyện hệ thống", "hệ thống sảng văn", "bàn tay vàng", "truyện vô địch"],
  },
  {
    name: "Xuyên Không",
    slug: "xuyen-khong",
    description: "Vượt qua không gian và thời gian mở ra cuộc đời hoàn toàn mới.",
    seoIntro:
      "Đọc truyện Xuyên Không đa chiều: mang tri thức hiện đại về cổ đại, xuyên vào tiểu thuyết hoặc bước sang thế giới tu chân huyền bí.",
    keywords: ["truyện xuyên không", "xuyên sách", "xuyên về cổ đại", "xuyên không full"],
  },
  {
    name: "Trọng Sinh",
    slug: "trong-sinh",
    description: "Sống lại một kiếp, bù đắp tiếc nuối và xoay chuyển càn khôn.",
    seoIntro:
      "Truyện Trọng Sinh kịch tính: quay ngược thời gian về thời niên thiếu cùng ký ức kiếp trước để bảo vệ người thân và bước lên đỉnh cao.",
    keywords: ["truyện trọng sinh", "trùng sinh báo thù", "trọng sinh đô thị", "sống lại một kiếp"],
  },
  {
    name: "Khoa Huyễn",
    slug: "khoa-huyen",
    description: "Tương lai tinh tế, công nghệ vượt thời đại và du hành vũ trụ.",
    seoIntro:
      "Khám phá dòng truyện Khoa Huyễn viễn tưởng: chiến hạm tinh tế, cơ giáp giữa các vì sao, tiến hoá gen và thế giới hậu tận thế.",
    keywords: ["truyện khoa huyễn", "mạt thế", "tinh tế cơ giáp", "khoa học viễn tưởng"],
  },
  {
    name: "Linh Dị",
    slug: "linh-di",
    description: "Những câu chuyện kỳ bí, huyền thuật dân gian và bóng đêm tâm linh.",
    seoIntro:
      "Truyện Linh Dị huyền bí lôi cuốn: phong thuỷ cổ thuật, giải mã những hiện tượng kỳ lạ trong đêm mưa và truyền thuyết dân gian.",
    keywords: ["truyện linh dị", "truyện tâm linh", "phong thuỷ huyền thuật", "kinh dị suy luận"],
  },
  {
    name: "Trinh Thám",
    slug: "trinh-tham",
    description: "Suy luận sắc bén, giải mã những hồ sơ vụ án hóc búa.",
    seoIntro:
      "Tuyển tập tiểu thuyết Trinh Thám phá án logic chặt chẽ: lần theo từng manh mối nhỏ để vạch trần chân tướng phía sau bức màn bí ẩn.",
    keywords: ["truyện trinh thám", "tiểu thuyết phá án", "suy luận logic", "hồ sơ vụ án"],
  },
  {
    name: "Võng Du",
    slug: "vong-du",
    description: "Thực tế ảo, trò chơi toàn cầu và hành trình chinh phục đỉnh cao.",
    seoIntro:
      "Truyện Võng Du thực tế ảo hấp dẫn: săn boss ẩn, xây dựng bang hội huyền thoại và đồng bộ sức mạnh từ thế giới game ra đời thực.",
    keywords: ["truyện võng du", "game thực tế ảo", "võng du chi", "trò chơi toàn cầu"],
  },
  {
    name: "Dị Giới",
    slug: "di-gioi",
    description: "Phiêu lưu tại những vùng đất ma pháp, kiếm thuật và chủng tộc kỳ lạ.",
    seoIntro:
      "Bước vào thế giới Dị Giới rộng mở với ma pháp sư, kỵ sĩ rồng, học viện phép thuật và những cuộc hành trình khám phá vùng đất chưa ai đặt chân.",
    keywords: ["truyện dị giới", "ma pháp kiếm thuật", "phiêu lưu dị giới", "light novel dị giới"],
  },
  {
    name: "Chữa Lành",
    slug: "chua-lanh",
    description: "Nhẹ nhàng, ấm áp, xoa dịu tâm hồn sau những bộn bề cuộc sống.",
    seoIntro:
      "Những bộ truyện Chữa Lành dịu dàng, điền văn bình yên, ẩm thực ấm áp giúp thư giãn tinh thần sau ngày dài làm việc.",
    keywords: ["truyện chữa lành", "điền văn nhẹ nhàng", "truyện ấm áp", "đọc truyện thư giãn"],
  },
];

export const NOVEL_STATUS_LABELS: Record<string, string> = {
  ongoing: "Đang ra",
  completed: "Hoàn thành",
  paused: "Tạm ngưng",
};

export type PageHeadInput = {
  title: string;
  description: string;
  path: string;
  ogType?: "website" | "book" | "article";
  image?: string;
  imageAlt?: string;
  keywords?: string[];
  noindex?: boolean;
  prevPath?: string | null;
  nextPath?: string | null;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
};

export function buildPageHead(input: PageHeadInput) {
  const canonicalUrl = `${SITE_URL}${input.path.startsWith("/") ? input.path : `/${input.path}`}`;
  const ogImage = input.image || `${SITE_URL}/og-default.jpg`;
  const robots = input.noindex
    ? "noindex,nofollow"
    : "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";

  const meta: Array<Record<string, string>> = [
    { title: input.title },
    { name: "description", content: input.description },
    { name: "robots", content: robots },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "vi_VN" },
    { property: "og:type", content: input.ogType ?? "website" },
    { property: "og:title", content: input.title },
    { property: "og:description", content: input.description },
    { property: "og:url", content: canonicalUrl },
    { property: "og:image", content: ogImage },
    { property: "og:image:alt", content: input.imageAlt || input.title },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: input.title },
    { name: "twitter:description", content: input.description },
    { name: "twitter:image", content: ogImage },
  ];

  if (input.keywords && input.keywords.length > 0) {
    meta.push({ name: "keywords", content: input.keywords.join(", ") });
  }
  if (input.author) {
    meta.push({ name: "author", content: input.author });
  }
  if (input.publishedTime) {
    meta.push({ property: "article:published_time", content: input.publishedTime });
  }
  if (input.modifiedTime) {
    meta.push({ property: "article:modified_time", content: input.modifiedTime });
  }

  const links: Array<Record<string, string>> = [
    { rel: "canonical", href: canonicalUrl },
    { rel: "alternate", hrefLang: "vi", href: canonicalUrl },
    { rel: "alternate", hrefLang: "x-default", href: canonicalUrl },
  ];

  if (input.prevPath) {
    links.push({ rel: "prev", href: `${SITE_URL}${input.prevPath}` });
  }
  if (input.nextPath) {
    links.push({ rel: "next", href: `${SITE_URL}${input.nextPath}` });
  }

  const ldItems = Array.isArray(input.jsonLd)
    ? input.jsonLd
    : input.jsonLd
      ? [input.jsonLd]
      : [];

  const scripts = ldItems.map((obj) => ({
    type: "application/ld+json",
    children: JSON.stringify(obj),
  }));

  return { meta, links, scripts };
}

export function buildWebsiteJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      alternateName: SITE_ALT_NAMES,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo.png`,
        width: 256,
        height: 256,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      alternateName: SITE_ALT_NAMES,
      url: SITE_URL,
      inLanguage: "vi-VN",
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/latest?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

export function buildFaqJsonLd(faqs: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
}
