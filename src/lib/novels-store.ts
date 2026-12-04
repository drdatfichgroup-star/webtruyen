import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { countWords, slugify } from "@/lib/slug";

export type NovelStatus = "ongoing" | "completed" | "paused";

export type Novel = {
  id: string;
  title: string;
  slug: string;
  author: string;
  translator: string;
  synopsis: string;
  coverUrl: string;
  genres: string[];
  tags: string[];
  status: NovelStatus;
  featured: boolean;
  views: number;
  chapterCount: number;
  wordCount: number;
  latestChapterAt: string;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChapterMeta = {
  id: string;
  novelId: string;
  chapterNumber: number;
  volumeTitle: string;
  title: string;
  wordCount: number;
  views: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ChapterDetail = ChapterMeta & {
  content: string;
};

const DEMO_NOVELS: Novel[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    title: "Vạn Cổ Kiếm Tôn",
    slug: "van-co-kiem-ton",
    author: "Thanh Phong Khách",
    translator: "Mê Truyện Các",
    synopsis:
      "Giữa đại lục Thương Lan rộng lớn vô biên, vạn tộc san sát, tông môn mọc lên như nấm.\n\nLục Trần vốn là thiếu niên phế mạch nơi trấn Thanh Vân nhỏ bé, tình cờ nhặt được một mảnh tàn kiếm gỉ sét bên bờ vực cổ. Từ khoảnh khắc tàn kiếm thức tỉnh **Thái Sơ Kiếm Điển**, con đường nghịch thiên tu hành chính thức mở ra.\n\n- Một kiếm trảm tinh hà, vạn kiếp bất diệt.\n- Bước qua cửu thiên thập địa, hỏi thế gian ai xứng làm đối thủ?",
    coverUrl:
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80",
    genres: ["Tiên Hiệp", "Huyền Huyễn", "Kiếm Hiệp"],
    tags: ["Kiếm Đạo", "Nhiệt Huyết", "Vô Địch"],
    status: "ongoing",
    featured: true,
    views: 12840,
    chapterCount: 2,
    wordCount: 530,
    latestChapterAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    createdBy: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    title: "Ta Có Hệ Thống Đọc Sách Thần Cấp",
    slug: "ta-co-he-thong-doc-sach-than-cap",
    author: "Mặc Vũ Giang Nam",
    translator: "Tàng Thư Viện Nhỏ",
    synopsis:
      'Xuyên không vào thế giới cao võ đầy rẫy hung thú ngoài thành, Tô Minh chỉ là một thủ thư bình thường của Học viện Tinh Hải.\n\nMay mắn thay, **Hệ Thống Đọc Sách Thần Cấp** thức tỉnh đúng lúc: chỉ cần đọc hết một cuốn bí tịch, công pháp hay tiểu thuyết, cậu đều có thể lĩnh ngộ tinh hoa bên trong!\n\n> "Ngươi khổ luyện mười năm mới đạt Tiểu Thành? Xin lỗi, ta vừa lật xong trang cuối đã Viên Mãn rồi!"',
    coverUrl:
      "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=600&q=80",
    genres: ["Đô Thị", "Hệ Thống", "Xuyên Không"],
    tags: ["Sảng Văn", "Hài Hước", "Học Viện"],
    status: "ongoing",
    featured: true,
    views: 9520,
    chapterCount: 1,
    wordCount: 270,
    latestChapterAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    createdBy: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    title: "Ánh Trăng Nơi Thành Phố Ngủ Quên",
    slug: "anh-trang-noi-thanh-pho-ngu-quen",
    author: "Hạ An Nhiên",
    translator: "Bản Sáng Tác",
    synopsis:
      "Sau năm năm du học trở về Sài Gòn, Lâm Hạ gặp lại Cố Minh Triết — người từng cùng cô đi qua những cơn mưa rào tuổi mười bảy rồi lặng lẽ biến mất không một lời từ biệt.\n\nMột người giờ là kiến trúc sư phục dựng di sản cổ, một người là bác sĩ ngoại khoa luôn thức trắng dưới ánh đèn phòng mổ. Giữa thành phố không ngủ, những lá thư chưa kịp gửi năm xưa dần được mở lại...",
    coverUrl:
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=600&q=80",
    genres: ["Ngôn Tình", "Đô Thị", "Chữa Lành"],
    tags: ["Thanh Xuân", "Gương Vỡ Lại Lành", "Hiện Đại"],
    status: "completed",
    featured: true,
    views: 18450,
    chapterCount: 1,
    wordCount: 255,
    latestChapterAt: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
    createdBy: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 120).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    title: "Hồ Sơ Bí Ẩn Đêm Mưa",
    slug: "ho-so-bi-an-dem-mua",
    author: "Trần Mặc",
    translator: "Nhóm Dịch Đêm Khuya",
    synopsis:
      "Một tiệm đồng hồ cổ nằm sâu trong con hẻm nhỏ chỉ mở cửa sau mười một giờ đêm.\n\nMỗi chiếc đồng hồ dừng kim được mang tới đây đều gắn với một vụ án chưa có lời giải hoặc một ký ức bị đánh cắp. Thám tử tư Kỳ Phong cùng cô chủ tiệm bí ẩn bắt đầu lần theo sợi dây định mệnh ẩn sau mười hai tiếng chuông ngân.",
    coverUrl:
      "https://images.unsplash.com/photo-1509021436665-8f07dbf5bf1d?auto=format&fit=crop&w=600&q=80",
    genres: ["Linh Dị", "Trinh Thám", "Huyền Huyễn"],
    tags: ["Phá Án", "Bí Ẩn", "Logic"],
    status: "ongoing",
    featured: false,
    views: 6310,
    chapterCount: 1,
    wordCount: 245,
    latestChapterAt: new Date(Date.now() - 1000 * 60 * 500).toISOString(),
    createdBy: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 160).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 500).toISOString(),
  },
];

const DEMO_CHAPTERS: ChapterDetail[] = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    novelId: "11111111-1111-4111-8111-111111111101",
    chapterNumber: 1,
    volumeTitle: "Quyển 1: Thanh Vân Khởi Phong",
    title: "Tàn kiếm bên bờ vực cổ",
    content:
      'Gió thu thổi qua dãy núi Thanh Vân mang theo hơi lạnh buốt giá của sương sớm.\n\nLục Trần khoác chiếc áo vải bạc màu, lưng đeo gùi thuốc vừa hái được trên vách đá dựng đứng. Năm nay hắn tròn mười sáu tuổi, nhưng kinh mạch trong cơ thể lại tắc nghẽn bẩm sinh, suốt ba năm ròng ở ngoại môn Thanh Vân Tông vẫn dừng lại ở Luyện Khí tầng một.\n\n"Chỉ còn ba ngày nữa là kỳ khảo hạch cuối năm rồi..." Lục Trần khẽ thở dài, bàn tay siết chặt dây gùi.\n\nĐúng lúc hắn chuẩn bị men theo lối mòn xuống núi, một tia chớp tím bất chợt xé toạc tầng mây dày đặc phía vực Đoạn Hồn. Mặt đất dưới chân rung chuyển dữ dội, vài tảng đá vụn lăn lóc xuống khe sâu thăm thẳm.\n\nKhi bụi mù tan dần, giữa khe nứt đá xanh hiện ra một thanh đoản kiếm gỉ sét chỉ còn một nửa lưỡi. Kỳ lạ thay, dù trải qua bao năm tháng phong sương, xung quanh thanh tàn kiếm ấy không hề có lấy một ngọn cỏ dại nào mọc nổi.\n\nLục Trần do dự một thoáng rồi cúi người nhặt lên. Ngay khoảnh khắc đầu ngón tay chạm vào chuôi kiếm lạnh ngắt, một luồng kiếm ý cổ xưa như vượt qua vạn năm thời gian ầm ầm chấn động thức hải của hắn!\n\n"Thái Sơ Kiếm Điển — Phá rồi mới lập, vạn mạch quy tông!"\n\nTừng dòng cổ tự vàng óng hiện lên rõ mồn một trong tâm trí. Luồng linh khí vốn ứ đọng suốt mười sáu năm trong cơ thể Lục Trần bỗng sôi trào như sông lớn vỡ đê, cuốn phăng mọi xiềng xích!',
    wordCount: 270,
    views: 420,
    isPublished: true,
    createdAt: DEMO_NOVELS[0].createdAt,
    updatedAt: DEMO_NOVELS[0].createdAt,
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    novelId: "11111111-1111-4111-8111-111111111101",
    chapterNumber: 2,
    volumeTitle: "Quyển 1: Thanh Vân Khởi Phong",
    title: "Nhất kiếm kinh hồng",
    content:
      'Suốt một đêm tĩnh tọa bên sườn núi, hơi thở của Lục Trần đã hoàn toàn thay đổi.\n\nNếu trước kia linh lực của hắn mỏng manh như sợi tơ trước gió, thì giờ đây mỗi nhịp hô hấp đều mang theo tiếng ngân khe khẽ tựa mũi kiếm vừa ra khỏi vỏ. Luyện Khí tầng hai, tầng ba, rồi chạm thẳng tới đỉnh phong tầng bốn!\n\nSáng hôm sau, diễn võ trường ngoại môn Thanh Vân Tông đã chật kín đệ tử.\n\n"Nhìn kìa, Lục Trần vẫn dám tới dự khảo hạch sao?" Một giọng cười nhạo vang lên từ phía đài cao. Vương Hổ — kẻ luôn ỷ thế có biểu ca ở nội môn — khoanh tay bước ra giữa sân, khí tức Luyện Khí tầng năm tỏa ra hùng hổ.\n\nTrưởng lão coi thi khẽ nhíu mày, cất giọng trầm ổn:\n"Trận thứ bảy: Lục Trần đấu với Vương Hổ. Điểm đến là dừng!"\n\nVương Hổ nhếch môi cười lạnh, chân đạp mạnh xuống nền đá xanh, quyền phong mang theo tiếng gió rít gào lao thẳng về phía trước: "Lục Trần, ngoan ngoãn nhận thua rồi rời tông môn đi!"\n\nĐứng trước đòn tấn công dồn dập, ánh mắt Lục Trần vẫn phẳng lặng như mặt hồ thu. Hắn chỉ khẽ nghiêng người nửa bước, tay phải cầm cành trúc thay kiếm khẽ vạch một đường cong thanh thoát giữa không trung.\n\nXoẹt!\n\nMột luồng kiếm khí vô hình bén nhọn lướt qua. Quyền phong của Vương Hổ lập tức tan rã, cả người hắn bị chấn lùi bảy bước liên tiếp, mũi cành trúc dừng lại cách yết hầu hắn đúng nửa tấc!\n\nCả diễn võ trường chìm vào sự im lặng tuyệt đối.',
    wordCount: 260,
    views: 395,
    isPublished: true,
    createdAt: DEMO_NOVELS[0].latestChapterAt,
    updatedAt: DEMO_NOVELS[0].latestChapterAt,
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    novelId: "11111111-1111-4111-8111-111111111102",
    chapterNumber: 1,
    volumeTitle: "Quyển 1: Thư Viện Tinh Hải",
    title: "Thủ thư tầng bảy",
    content:
      'Thư viện Học viện Tinh Hải có bảy tầng, nhưng tầng cao nhất quanh năm vắng bóng sinh viên.\n\nNguyên nhân rất đơn giản: sáu tầng dưới đều lưu trữ công pháp chiến đấu thực chiến và giáo trình khoa học võ đạo hiện đại, còn tầng bảy chỉ toàn sách cổ chép tay, tạp ký địa lý và những cuốn bí tịch tàn khuyết chẳng ai tu luyện thành công.\n\nTô Minh đặt chồng sách vừa phân loại lên kệ gỗ sồi, tiện tay phủi lớp bụi mỏng trên bìa cuốn «Cơ Sở Dẫn Khí Quyết» cũ kỹ.\n\n[Đinh! Phát hiện ký chủ hoàn thành kiểm duyệt 1.000 đầu sách đầu tiên.]\n[Hệ Thống Đọc Sách Thần Cấp chính thức kích hoạt!]\n\nTô Minh khựng người, chớp mắt nhìn dòng chữ xanh nhạt lơ lửng ngay trước võng mạc.\n\n"Ba năm kể từ ngày xuyên không, cuối cùng kim thủ chỉ cũng chịu lên tiếng rồi?" Tim cậu đập thình thịch đầy phấn khích.\n\nCậu thử mở trang đầu tiên của cuốn «Cơ Sở Dẫn Khí Quyết» ra đọc chăm chú. Từng dòng chú giải khô khan trôi qua chưa đầy mười phút, khi trang giấy cuối cùng khép lại, âm thanh quen thuộc lại vang lên trong đầu:\n\n[Chúc mừng ký chủ đọc xong «Cơ Sở Dẫn Khí Quyết»!]\n[Phần thưởng: Độ thông thạo Dẫn Khí Quyết đạt cấp Viên Mãn + Khí huyết tăng 1.5 điểm!]\n\nMột luồng nhiệt lưu ấm áp tức khắc lan tỏa khắp tứ chi bách hài. Tô Minh ngẩng đầu nhìn hàng vạn cuốn sách xếp kín dãy hành lang tầng bảy, khóe môi bất giác cong lên rạng rỡ:\n\n"Xem ra công việc thủ thư này... ta phải gắn bó lâu dài rồi!"',
    wordCount: 270,
    views: 380,
    isPublished: true,
    createdAt: DEMO_NOVELS[1].latestChapterAt,
    updatedAt: DEMO_NOVELS[1].latestChapterAt,
  },
  {
    id: "22222222-2222-4222-8222-222222222204",
    novelId: "11111111-1111-4111-8111-111111111103",
    chapterNumber: 1,
    volumeTitle: "Phần 1: Mùa Mưa Năm Ấy",
    title: "Chuyến bay đêm về lại Sài Gòn",
    content:
      'Máy bay hạ cánh xuống sân bay Tân Sơn Nhất khi đồng hồ đã điểm mười một giờ khuya.\n\nNgoài khung cửa kính, một cơn mưa cuối thu vừa tạnh để lại mặt đường ướt loáng phản chiếu ánh đèn vàng ấm áp. Lâm Hạ kéo chiếc vali bạc đi qua sảnh đón khách, hít một hơi thật sâu mùi không khí ẩm đặc trưng của thành phố mà cô đã xa cách tròn năm năm.\n\n"Hạ! Bên này!"\n\nCô bạn thân Khánh Linh vẫy tay rối rít từ phía hàng rào chắn, chạy tới ôm chầm lấy cô: "Cậu gầy đi đấy nhé! Đi thôi, tớ đặt sẵn cháo ếch nóng hổi cho cậu rồi."\n\nChiếc taxi lướt chậm qua đại lộ rợp bóng cây sao đen. Lâm Hạ tựa đầu vào cửa kính, ánh mắt vô tình lướt qua tòa nhà bệnh viện trung tâm vừa sáng đèn cấp cứu ở ngã tư phía trước.\n\nDưới mái hiên ướt mưa của sảnh khoa Ngoại, một người đàn ông cao gầy trong chiếc áo blouse trắng đang cúi đầu châm điếu thuốc nhưng lại thôi, chỉ lặng lẽ kẹp giữa hai ngón tay rồi ngước nhìn bầu trời đêm.\n\nDù chỉ là hai giây lướt qua trong ánh đèn xe mờ ảo, nhịp tim Lâm Hạ vẫn khựng lại một nhịp.\n\nCố Minh Triết.\n\nNăm năm trôi qua, đường nét gương mặt ấy đã điềm tĩnh và sắc sảo hơn rất nhiều so với chàng trai mười tám tuổi từng che ô cho cô suốt con đường Nguyễn Du ngập nước năm nào.',
    wordCount: 255,
    views: 365,
    isPublished: true,
    createdAt: DEMO_NOVELS[2].latestChapterAt,
    updatedAt: DEMO_NOVELS[2].latestChapterAt,
  },
  {
    id: "22222222-2222-4222-8222-222222222205",
    novelId: "11111111-1111-4111-8111-111111111104",
    chapterNumber: 1,
    volumeTitle: "Hồ Sơ 01: Chiếc Đồng Hồ Quả Quýt",
    title: "Vị khách lúc mười hai giờ kém năm",
    content:
      'Chuông gió bằng đồng treo trước hiên tiệm Thời Gian Cũ khẽ ngân lên hai tiếng lanh lảnh.\n\nKỳ Phong đặt tách cà phê đen xuống mặt bàn gỗ mun, ngước nhìn người đàn ông vừa bước vào. Áo măng tô xám của vị khách ướt sẫm nước mưa, bàn tay run rẩy đặt lên quầy kính một chiếc đồng hồ quả quýt bằng bạc đã xỉn màu.\n\n"Cô chủ... tôi nghe người ta nói tiệm này có thể sửa được những chiếc đồng hồ dừng lại vì oán niệm?" Giọng ông ta khàn đặc.\n\nTừ sau tấm rèm nhung đỏ, thiếu nữ mặc sườn xám màu mực nhạt chậm rãi bước ra. Đôi mắt đen thẫm của nàng dừng lại trên mặt kính nứt hình mạng nhện của chiếc đồng hồ: kim giờ và kim phút đều kẹt cứng ở con số 11 giờ 55 phút.\n\n"Đồng hồ dừng lúc mười hai giờ kém năm đêm ngày mười bốn tháng bảy, ba năm trước." Nàng khẽ chạm đầu ngón tay lên nắp bạc chạm hoa văn cổ, giọng nói nhẹ như khói sương. "Nhưng thứ ông thật sự muốn tìm không phải là nhịp chạy của bánh răng, mà là người đã biến mất trong căn phòng khóa kín đêm hôm đó, đúng chứ?"\n\nSắc mặt vị khách tái nhợt trong chớp mắt.\n\nKỳ Phong khẽ mở cuốn sổ tay da bò trên bàn, đầu bút máy bắt đầu ghi xuống dòng đầu tiên của hồ sơ đêm mưa.',
    wordCount: 245,
    views: 355,
    isPublished: true,
    createdAt: DEMO_NOVELS[3].latestChapterAt,
    updatedAt: DEMO_NOVELS[3].latestChapterAt,
  },
];

function mapNovelRow(row: any): Novel {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug || slugify(row.title),
    author: row.author || "Khuyết Danh",
    translator: row.translator || "",
    synopsis: row.synopsis || "",
    coverUrl: row.cover_url || "",
    genres: Array.isArray(row.genres) ? row.genres : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    status: (row.status as NovelStatus) || "ongoing",
    featured: Boolean(row.featured),
    views: Number(row.views ?? 0),
    chapterCount: Number(row.chapter_count ?? 0),
    wordCount: Number(row.word_count ?? 0),
    latestChapterAt: row.latest_chapter_at || row.updated_at || row.created_at,
    createdBy: row.created_by ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

function mapChapterMeta(row: any): ChapterMeta {
  return {
    id: row.id,
    novelId: row.novel_id,
    chapterNumber: Number(row.chapter_number ?? 1),
    volumeTitle: row.volume_title ?? "",
    title: row.title,
    wordCount: Number(row.word_count ?? 0),
    views: Number(row.views ?? 0),
    isPublished: row.is_published ?? true,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

function isMissingSchemaError(err: any): boolean {
  if (!err) return false;
  const code = String(err.code ?? "");
  const msg = String(err.message ?? "");
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    msg.includes("Could not find the table") ||
    msg.includes("relation \"public.novels\" does not exist")
  );
}

const CACHE_KEY = "metruyencac_novels_v1";
const listeners = new Set<() => void>();

let cache: Novel[] = (() => {
  if (typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
  }
  return [];
})();

let loaded = cache.length > 0;
let loadingPromise: Promise<Novel[]> | null = null;
let missingSchema = false;

function emit() {
  if (typeof window !== "undefined" && cache.length > 0 && !missingSchema) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch {
      // ignore
    }
  }
  listeners.forEach((fn) => fn());
}

export async function fetchNovels(): Promise<Novel[]> {
  try {
    const { data, error } = await supabase
      .from("novels")
      .select("*")
      .order("latest_chapter_at", { ascending: false });

    if (error) {
      if (isMissingSchemaError(error)) {
        missingSchema = true;
        cache = DEMO_NOVELS;
        loaded = true;
        emit();
        return DEMO_NOVELS;
      }
      console.error("fetchNovels error:", error);
      return cache.length > 0 ? cache : DEMO_NOVELS;
    }

    missingSchema = false;
    const list = (data ?? []).map(mapNovelRow);
    cache = list;
    loaded = true;
    emit();
    return list;
  } catch (err) {
    console.error("fetchNovels exception:", err);
    return cache.length > 0 ? cache : DEMO_NOVELS;
  }
}

export function loadNovels(): Promise<Novel[]> {
  if (loadingPromise) return loadingPromise;
  loadingPromise = fetchNovels().finally(() => {
    loadingPromise = null;
  });
  return loadingPromise;
}

export function useNovels(initialNovels?: Novel[]): Novel[] {
  if (initialNovels && initialNovels.length > 0 && (!loaded || cache.length === 0)) {
    cache = initialNovels;
    loaded = true;
  }
  const [, setTick] = useState(0);
  useEffect(() => {
    const cb = () => setTick((n) => n + 1);
    listeners.add(cb);
    if (!loaded && !loadingPromise) loadNovels();
    else cb();
    return () => {
      listeners.delete(cb);
    };
  }, []);
  return cache;
}

export function useNovelsStatus(): { loaded: boolean; missingSchema: boolean } {
  const [, setTick] = useState(0);
  useEffect(() => {
    const cb = () => setTick((n) => n + 1);
    listeners.add(cb);
    if (!loaded && !loadingPromise) loadNovels();
    return () => {
      listeners.delete(cb);
    };
  }, []);
  return { loaded, missingSchema };
}

export type RatingSummary = {
  average: number;
  count: number;
};

export async function fetchNovelWithChapters(
  novelId: string,
): Promise<{
  novel: Novel | null;
  chapters: ChapterMeta[];
  relatedNovels: Novel[];
  ratingSummary: RatingSummary;
}> {
  const [
    { data: novelRow, error: novelErr },
    { data: chRows, error: chErr },
    { data: ratingRows },
    allList,
  ] = await Promise.all([
    supabase.from("novels").select("*").eq("id", novelId).maybeSingle(),
    supabase
      .from("chapters")
      .select(
        "id, novel_id, chapter_number, volume_title, title, word_count, views, is_published, created_at, updated_at",
      )
      .eq("novel_id", novelId)
      .order("chapter_number", { ascending: true }),
    supabase.from("ratings").select("score").eq("novel_id", novelId),
    fetchNovels(),
  ]);

  if (novelErr && isMissingSchemaError(novelErr)) {
    missingSchema = true;
    const demoNovel = DEMO_NOVELS.find((n) => n.id === novelId) ?? null;
    const demoChs = DEMO_CHAPTERS.filter((c) => c.novelId === novelId);
    const related = DEMO_NOVELS.filter((n) => n.id !== novelId).slice(0, 6);
    return {
      novel: demoNovel,
      chapters: demoChs,
      relatedNovels: related,
      ratingSummary: { average: 0, count: 0 },
    };
  }

  if (chErr) console.error("fetchNovelWithChapters chapters error:", chErr);

  const novel = novelRow ? mapNovelRow(novelRow) : null;
  const scores = (ratingRows ?? []).map((r: any) => Number(r.score)).filter((n) => n >= 1 && n <= 5);
  const ratingSummary: RatingSummary = {
    count: scores.length,
    average: scores.length
      ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1))
      : 0,
  };

  const relatedNovels = novel
    ? allList
        .filter(
          (n) =>
            n.id !== novel.id &&
            (n.genres.some((g) => novel.genres.includes(g)) || n.author === novel.author),
        )
        .slice(0, 6)
    : [];

  return {
    novel,
    chapters: (chRows ?? []).map(mapChapterMeta),
    relatedNovels:
      relatedNovels.length > 0
        ? relatedNovels
        : allList.filter((n) => n.id !== novelId).slice(0, 6),
    ratingSummary,
  };
}

export async function fetchChapterReaderData(
  novelId: string,
  chapterId: string,
): Promise<{
  novel: Novel | null;
  chapter: ChapterDetail | null;
  chapters: ChapterMeta[];
  prevChapter: ChapterMeta | null;
  nextChapter: ChapterMeta | null;
}> {
  const [{ data: novelRow, error: novelErr }, { data: chRow }, { data: allChRows }] =
    await Promise.all([
      supabase.from("novels").select("*").eq("id", novelId).maybeSingle(),
      supabase.from("chapters").select("*").eq("id", chapterId).maybeSingle(),
      supabase
        .from("chapters")
        .select(
          "id, novel_id, chapter_number, volume_title, title, word_count, views, is_published, created_at, updated_at",
        )
        .eq("novel_id", novelId)
        .order("chapter_number", { ascending: true }),
    ]);

  if (novelErr && isMissingSchemaError(novelErr)) {
    missingSchema = true;
    const novel = DEMO_NOVELS.find((n) => n.id === novelId) ?? null;
    const chapters = DEMO_CHAPTERS.filter((c) => c.novelId === novelId);
    const idx = chapters.findIndex((c) => c.id === chapterId);
    const chapter = idx >= 0 ? chapters[idx] : null;
    return {
      novel,
      chapter,
      chapters,
      prevChapter: idx > 0 ? chapters[idx - 1] : null,
      nextChapter: idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null,
    };
  }

  const novel = novelRow ? mapNovelRow(novelRow) : null;
  const chapters = (allChRows ?? []).map(mapChapterMeta);
  const chapter: ChapterDetail | null = chRow
    ? {
        ...mapChapterMeta(chRow),
        content: chRow.content ?? "",
      }
    : null;

  const idx = chapters.findIndex((c) => c.id === chapterId);

  return {
    novel,
    chapter,
    chapters,
    prevChapter: idx > 0 ? chapters[idx - 1] : null,
    nextChapter: idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null,
  };
}

export async function fetchChapterDetail(chapterId: string): Promise<ChapterDetail | null> {
  const { data, error } = await supabase
    .from("chapters")
    .select("*")
    .eq("id", chapterId)
    .maybeSingle();
  if (error) {
    if (isMissingSchemaError(error)) {
      return DEMO_CHAPTERS.find((c) => c.id === chapterId) ?? null;
    }
    throw error;
  }
  if (!data) return null;
  return {
    ...mapChapterMeta(data),
    content: data.content ?? "",
  };
}

export type SaveNovelInput = {
  id?: string;
  title: string;
  author: string;
  translator: string;
  synopsis: string;
  coverUrl: string;
  genres: string[];
  tags: string[];
  status: NovelStatus;
  featured?: boolean;
};

export async function saveNovel(input: SaveNovelInput): Promise<string> {
  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (!userId) throw new Error("Bạn cần đăng nhập để đăng hoặc chỉnh sửa truyện.");

  const payload = {
    title: input.title.trim(),
    slug: slugify(input.title),
    author: input.author.trim() || "Khuyết Danh",
    translator: input.translator.trim(),
    synopsis: input.synopsis.trim(),
    cover_url: input.coverUrl.trim(),
    genres: input.genres,
    tags: input.tags,
    status: input.status,
    ...(typeof input.featured === "boolean" ? { featured: input.featured } : {}),
  };

  if (input.id) {
    const { error } = await supabase.from("novels").update(payload).eq("id", input.id);
    if (error) throw error;
    await fetchNovels();
    return input.id;
  }

  const { data, error } = await supabase
    .from("novels")
    .insert({ ...payload, created_by: userId })
    .select("id")
    .single();
  if (error) throw error;
  await fetchNovels();
  return data.id;
}

export async function deleteNovel(id: string): Promise<void> {
  const { error } = await supabase.from("novels").delete().eq("id", id);
  if (error) throw error;
  await fetchNovels();
}

export async function toggleNovelFeatured(id: string, featured: boolean): Promise<void> {
  const { error } = await supabase.from("novels").update({ featured }).eq("id", id);
  if (error) throw error;
  await fetchNovels();
}

export type SaveChapterInput = {
  id?: string;
  novelId: string;
  chapterNumber: number;
  volumeTitle: string;
  title: string;
  content: string;
  isPublished?: boolean;
};

export async function saveChapter(input: SaveChapterInput): Promise<string> {
  const payload = {
    novel_id: input.novelId,
    chapter_number: Math.max(1, Math.floor(input.chapterNumber)),
    volume_title: input.volumeTitle.trim(),
    title: input.title.trim(),
    content: input.content,
    word_count: countWords(input.content),
    is_published: input.isPublished ?? true,
  };

  if (input.id) {
    const { error } = await supabase.from("chapters").update(payload).eq("id", input.id);
    if (error) throw error;
    await fetchNovels();
    return input.id;
  }

  const { data, error } = await supabase
    .from("chapters")
    .insert(payload)
    .select("id")
    .single();
  if (error) throw error;
  await fetchNovels();
  return data.id;
}

export async function deleteChapter(id: string): Promise<void> {
  const { error } = await supabase.from("chapters").delete().eq("id", id);
  if (error) throw error;
  await fetchNovels();
}

export async function uploadNovelCover(file: File): Promise<string> {
  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (!userId) throw new Error("Bạn cần đăng nhập để tải ảnh bìa lên.");

  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from("novel-covers").upload(path, file, {
    cacheControl: "3600",
    upsert: true,
  });
  if (error) throw error;

  const { data } = supabase.storage.from("novel-covers").getPublicUrl(path);
  return data.publicUrl;
}

export async function incrementChapterViewOnce(chapterId: string): Promise<void> {
  if (typeof window === "undefined" || missingSchema) return;
  const key = `viewed_ch_${chapterId}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    await supabase.rpc("increment_chapter_view", { _chapter_id: chapterId });
  } catch {
    // ignore view counter error
  }
}
