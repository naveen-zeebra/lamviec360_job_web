export function isVietnamese(lang) {
  return lang === "VN" || lang === "VI";
}

export function getLangCode(lang) {
  return isVietnamese(lang) ? "vi" : "en";
}

export function monogramOf(name) {
  const words = String(name || "LV")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "LV";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function jobDetailHref(job) {
  const slug =
    (job?.title || "job")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    job?.id;
  return `/job-detail/${encodeURIComponent(slug)}`;
}

export function formatEditorialDate(job, lang) {
  const isVi = isVietnamese(lang);
  if (job?.created_at) {
    const d = new Date(job.created_at);
    if (!Number.isNaN(d.getTime())) {
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    }
  }
  return isVi ? job?.postedVi || "Gần đây" : job?.posted || "Recently";
}

export function fillTemplate(template, vars) {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    template
  );
}

export function numericSalaryHint(job) {
  if (job?.salary_max) return Number(job.salary_max) || 0;
  if (job?.salary_min) return Number(job.salary_min) || 0;
  const parsed = parseInt(String(job?.salary || "").replace(/,/g, ""), 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function parseJobSalaryRange(job) {
  let min =
    job?.salary_min !== undefined && job?.salary_min !== null
      ? Number(job.salary_min)
      : null;
  let max =
    job?.salary_max !== undefined && job?.salary_max !== null
      ? Number(job.salary_max)
      : null;
  const s = String(job?.salary || "").toLowerCase();
  const isNegotiable = Boolean(
    job?.is_negotiable || s.includes("negotiable") || s.includes("thỏa thuận")
  );

  if (min === null && max === null && s) {
    const mMatch = s.match(/(\d+(?:\.\d+)?)\s*m\b/gi);
    if (mMatch && mMatch.length >= 2) {
      min = parseFloat(mMatch[0]) * 1_000_000;
      max = parseFloat(mMatch[1]) * 1_000_000;
    } else if (mMatch && mMatch.length === 1) {
      min = parseFloat(mMatch[0]) * 1_000_000;
      max = min;
    } else {
      const digits = s.replace(/,/g, "").match(/\d{7,10}/g);
      if (digits && digits.length >= 2) {
        min = Number(digits[0]);
        max = Number(digits[1]);
      } else if (digits && digits.length === 1) {
        min = Number(digits[0]);
      }
    }
  }
  return { min, max, isNegotiable };
}

export function matchJobsToSkills(jobs, candidateSkills = [], extraText = "", limit = 3) {
  const normalizedSkills = [
    ...new Set(
      (candidateSkills || [])
        .map((s) => String(s || "").trim().toLowerCase())
        .filter((s) => s.length >= 2)
    ),
  ];
  const lowerExtra = String(extraText || "").toLowerCase();

  return (jobs || [])
    .filter((j) => j && j.isLive !== false)
    .map((job) => {
      const jobSkills = Array.isArray(job.skills) ? job.skills : [];
      const hay = `${job.title || ""} ${job.titleVi || ""} ${jobSkills.join(" ")} ${
        job.description || ""
      }`.toLowerCase();

      if (normalizedSkills.length > 0) {
        const hits = normalizedSkills.filter((skill) => hay.includes(skill)).length;
        const jobTargets = jobSkills.length > 0 ? jobSkills.length : normalizedSkills.length;
        const rawScore = Math.round((hits / Math.max(1, Math.min(jobTargets, 6))) * 100);
        const percent = hits > 0 ? Math.min(98, Math.max(45, rawScore)) : 0;
        return { job, percent };
      }

      if (lowerExtra) {
        const tokens = jobSkills
          .map((s) => String(s).trim().toLowerCase())
          .filter((s) => s.length >= 2);
        const hits = tokens.filter((tk) => lowerExtra.includes(tk)).length;
        const percent =
          hits > 0 ? Math.min(96, Math.round((hits / Math.max(1, tokens.length)) * 100)) : 0;
        return { job, percent };
      }

      return { job, percent: 0 };
    })
    .filter((entry) => entry.percent > 0)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, limit);
}

export function computeSkillMatch(requiredSkills = [], profileSkills = []) {
  const req = (requiredSkills || []).map((s) => String(s || "").trim()).filter(Boolean);
  if (req.length === 0) return null;
  const owned = new Set(
    (profileSkills || []).map((s) => String(s || "").trim().toLowerCase()).filter(Boolean)
  );
  const matched = [];
  const missing = [];
  req.forEach((skill) => {
    const low = skill.toLowerCase();
    const isHit =
      owned.has(low) ||
      Array.from(owned).some((p) => p.includes(low) || low.includes(p));
    if (isHit) matched.push(skill);
    else missing.push(skill);
  });
  const percent = Math.round((matched.length / req.length) * 100);
  return { matched, missing, percent };
}

export const MAJOR_CITIES = new Set([
  "Ho Chi Minh City",
  "Ha Noi",
  "Hanoi",
  "Da Nang",
  "Hai Phong",
  "Can Tho",
  "Hue",
]);

export const EDITORIAL_SALARY_BANDS = [
  { id: "under-15m", vi: "Dưới 15 triệu", en: "Under 15 million" },
  { id: "15m-30m", vi: "15 – 30 triệu", en: "15 – 30 million" },
  { id: "30m-50m", vi: "30 – 50 triệu", en: "30 – 50 million" },
  { id: "over-50m", vi: "Trên 50 triệu", en: "Over 50 million" },
  { id: "negotiable", vi: "Thỏa thuận", en: "Negotiable" },
];

export const EDITORIAL_COPY = {
  vi: {
    skipToContent: "Bỏ qua đến nội dung chính",
    nav: ["Việc làm", "Công ty", "Dành cho nhà tuyển dụng"],
    navLabel: "Điều hướng chính",
    login: "Đăng nhập",
    register: "Đăng ký",
    menu: "Menu",
    logoAlt: "Biểu tượng LàmViệc360",
    tagline: "Việc làm tại Việt Nam",
    heroTitle: "Việc làm tạo nên giá trị.",
    heroText: "Tìm việc trên khắp Việt Nam. Không cần đăng nhập để tìm việc.",
    heroImageAlt:
      "Nhà tuyển dụng và ứng viên trò chuyện trên hai ghế bành trong một phòng làm việc sáng sủa",
    heroFacts: [
      "Nhà tuyển dụng được xác minh trước khi đăng tin",
      "Ứng tuyển bằng một lần bấm",
      "Tiếng Việt và tiếng Anh",
    ],
    popularSearches: "Tìm nhiều:",
    popularKeywords: [
      "Kế toán",
      "Kỹ sư phần mềm",
      "Bán hàng",
      "Chăm sóc khách hàng",
      "Backend Engineer",
    ],
    searchLabel: "Tìm việc làm",
    keywordLabel: "Từ khóa",
    keywordPlaceholder: "Chức danh, kỹ năng hoặc công ty",
    locationLabel: "Địa điểm",
    locationPlaceholder: "Tất cả địa điểm",
    locationCities: "Thành phố trực thuộc trung ương",
    locationProvinces: "Tỉnh",
    industryLabel: "Ngành nghề",
    industryAll: "Tất cả ngành nghề",
    salaryLabel: "Mức lương (VND)",
    salaryAll: "Mọi mức lương",
    typeLabel: "Loại hình",
    typeAll: "Tất cả loại hình",
    moreFilters: "Bộ lọc khác",
    searchButton: "Tìm việc",
    hiringNow: "Đang tuyển",
    verifiedEmployersAria: "Nhà tuyển dụng đã xác minh",
    jobsHeading: "Việc làm mới",
    liveTag: "Cập nhật trực tiếp",
    featuredFirst: "Việc làm nổi bật luôn đứng đầu danh sách.",
    featured: "Nổi bật",
    postedOn: "Đăng {date}",
    sortHomeLabel: "Sắp xếp trong kết quả",
    sortOptions: [
      { value: "recent", label: "Mới nhất" },
      { value: "salary", label: "Lương cao nhất" },
      { value: "title", label: "Theo chức danh" },
    ],
    allJobs: "Xem tất cả việc làm",
    noJobsYet: "Chưa có tin tuyển dụng nào đang mở.",
    employersSliderKicker: "Công ty đã xác minh",
    employersHeading: "Nhà tuyển dụng đang tuyển",
    showing: "Hiển thị {from}-{to} / {total} công ty",
    pause: "Tạm dừng chuyển động",
    play: "Tiếp tục chuyển động",
    previous: "Công ty trước",
    next: "Công ty tiếp theo",
    carousel: "băng chuyền",
    openingOne: "1 vị trí đang tuyển",
    openings: "{n} vị trí đang tuyển",
    viewCompany: "Xem công ty",
    swipeHint: "Vuốt để xem thêm",
    employersPolicy: "Chỉ hiển thị nhà tuyển dụng đã xác minh và đang có tin tuyển dụng.",
    employersAll: "Xem tất cả công ty",
    companyLogo: "Logo {name}",
    advertisement: "Quảng cáo",
    adsHeading: "Đối tác tuyển dụng",
    fromPlatform: "Từ LàmViệc360",
    platformHeading: "Công cụ",
    opensNewTab: "mở tab mới",
    houseCards: [
      {
        label: "Từ LàmViệc360",
        headline: "Đưa thương hiệu của bạn đến ứng viên.",
        text: "Đăng tin tuyển dụng và giới thiệu nhà tuyển dụng của bạn trên LàmViệc360.",
        link: "Dành cho nhà tuyển dụng",
        external: true,
      },
      {
        label: "Từ LàmViệc360",
        headline: "Hồ sơ chuyên nghiệp, ứng tuyển một chạm.",
        text: "Tạo tài khoản ứng viên miễn phí để theo dõi trạng thái hồ sơ và nhận gợi ý việc làm phù hợp.",
        link: "Tạo hồ sơ miễn phí",
        href: "/register",
      },
      {
        label: "Từ LàmViệc360",
        headline: "Luyện phỏng vấn thông minh cùng AI.",
        text: "Chuẩn bị câu hỏi theo từng vị trí trước buổi phỏng vấn chính thức.",
        link: "Khám phá luyện phỏng vấn AI",
        href: "/ai-interview-prep",
      },
    ],
    platformTools: [
      { label: "Từ LàmViệc360", title: "Dành cho nhà tuyển dụng", external: true },
      { label: "Từ LàmViệc360", title: "Tìm việc theo kỹ năng", href: "/jobs" },
      { label: "Từ LàmViệc360", title: "Cẩm nang nghề nghiệp", href: "/resources" },
    ],
    eventsKicker: "Sự kiện tháng",
    eventsHeading: (month, year) => `Sự kiện tháng ${month}/${year}`,
    eventsSubtitle: "Hội thảo, webinar và triển lãm dành cho ứng viên và nhà tuyển dụng",
    eventsNote: "Chi tiết sự kiện nằm trên trang của đơn vị tổ chức và mở trong tab mới.",
    eventsEmpty: "Tháng này chưa có sự kiện. Hãy quay lại sau.",
    viewDetails: "Xem chi tiết",
    employersKicker: "Dành cho nhà tuyển dụng",
    employersPanelTitle: "Tuyển đúng người.",
    employersPanelText: "Tuyển dụng trên khắp Việt Nam, quản lý hồ sơ tại một nơi.",
    postJob: "Đăng tin tuyển dụng",
    employersImageAlt: "Hai chuyên viên nhân sự cùng xem hồ sơ ứng viên bên bàn gỗ",
    employerSteps: [
      ["Đăng ký công ty", "Duyệt trong 1–2 ngày làm việc."],
      ["Đăng tin tuyển dụng", "Tin hiển thị sau khi duyệt."],
      ["Theo dõi ứng viên", "Chuyển bước, ghi chú và phản hồi."],
    ],
    languageButtonLabel: "Ngôn ngữ: Tiếng Việt",
    languageMenuLabel: "Ngôn ngữ",
    footerNotice: "© LàmViệc360. Kết nối nhân tài với cơ hội nghề nghiệp trên khắp Việt Nam.",
    backHome: "Về trang chủ",
    resultsTitle: "Kết quả tìm kiếm",
    resultsCount: "Hiển thị {from}-{to} / {total} việc làm phù hợp",
    titleLabel: "Chức danh",
    titlePlaceholder: "VD: Frontend, Kế toán",
    salaryFromLabel: "Lương từ (VND)",
    salaryToLabel: "Lương đến (VND)",
    applyFilters: "Áp dụng bộ lọc",
    clearFilters: "Xóa bộ lọc",
    filters: "Bộ lọc",
    workModeLabel: "Hình thức làm việc",
    workModeAll: "Tất cả hình thức",
    experienceLabel: "Kinh nghiệm",
    experienceAll: "Mọi cấp độ",
    companyLabel: "Công ty",
    companyAll: "Tất cả công ty",
    resultsEmpty: "Không tìm thấy việc làm phù hợp. Hãy thử bỏ bớt bộ lọc hoặc đổi từ khóa.",
    pageOf: "Trang {page} / {pages}",
    previousPage: "Trang trước",
    nextPage: "Trang sau",
    pagination: "Phân trang",
    resultsCap: "Hiển thị các việc làm đang mở và đã được kiểm duyệt trên LàmViệc360.",
    applied: "Đã ứng tuyển",
    saveJob: "Lưu việc",
    unsaveJob: "Bỏ lưu việc",
    saved: "Đã lưu",
    loginToSave: "Vui lòng đăng nhập để lưu việc làm.",
    jobSaved: "Đã lưu việc làm",
    jobUnsaved: "Đã bỏ lưu việc làm",
    resumeTitle: "Nhận gợi ý việc làm từ CV của bạn",
    resumeSubtitle: "Thêm CV để xem những việc làm phù hợp với kỹ năng của bạn.",
    resumeUpload: "Tải CV lên",
    resumeReplace: "Chọn tệp khác",
    resumeAdded: "Đã thêm {name}",
    resumeMatchesTitle: "Phù hợp với bạn",
    resumeNoMatches: "Chưa có việc làm nào khớp với kỹ năng trên hồ sơ hoặc CV của bạn.",
    resumeMatchLabel: "Khớp {percent}%",
    resumeHint: "Gợi ý dựa trên kỹ năng trích xuất từ CV và hồ sơ của bạn.",
    companiesKicker: "Công ty",
    companiesTitle: "Khám phá nhà tuyển dụng",
    companiesDesc: "Xem công ty đã xác minh, văn hóa làm việc và các vị trí đang tuyển.",
    searchCompaniesLabel: "Tìm theo tên công ty hoặc ngành",
    onlyHiringNow: "Chỉ công ty đang tuyển",
    verifiedOnlyLabel: "Chỉ công ty đã xác minh",
    companiesCount: "{count} công ty",
    loadingCompanies: "Đang tải danh sách công ty...",
    noCompanyFound: "Không tìm thấy công ty",
    noCompanyFoundDesc: "Hãy thử từ khóa khác hoặc bỏ bớt bộ lọc.",
    verifiedBadge: "Đã xác minh",
    noOpenPositions: "Chưa có vị trí",
    verifiedCompanyKicker: "Công ty đã xác minh",
    unverifiedCompanyKicker: "Hồ sơ công ty",
    aboutTab: "Giới thiệu",
    cultureTab: "Văn hóa",
    benefitsTab: "Phúc lợi",
    contactTab: "Liên hệ",
    aboutCompanyLabel: "Về công ty",
    openPositionsHeading: "Đang tuyển",
    noOpenPositionsCompany: "Hiện chưa có vị trí đang mở.",
  },
  en: {
    skipToContent: "Skip to main content",
    nav: ["Jobs", "Companies", "For employers"],
    navLabel: "Primary",
    login: "Log in",
    register: "Register",
    menu: "Menu",
    logoAlt: "LàmViệc360 logo",
    tagline: "Jobs in Vietnam",
    heroTitle: "Work that creates value.",
    heroText: "Find jobs across Vietnam. No login needed to search.",
    heroImageAlt:
      "A recruiter and a job seeker talking in two armchairs in a bright office lounge",
    heroFacts: [
      "Employers are verified before they post",
      "Apply in one click",
      "Vietnamese and English",
    ],
    popularSearches: "Popular:",
    popularKeywords: [
      "Accountant",
      "Software engineer",
      "Sales",
      "Customer service",
      "Backend Engineer",
    ],
    searchLabel: "Search jobs",
    keywordLabel: "Keyword",
    keywordPlaceholder: "Job title, skill or company",
    locationLabel: "Location",
    locationPlaceholder: "All locations",
    locationCities: "Cities",
    locationProvinces: "Provinces",
    industryLabel: "Industry",
    industryAll: "All industries",
    salaryLabel: "Salary (VND)",
    salaryAll: "Any salary",
    typeLabel: "Job type",
    typeAll: "All job types",
    moreFilters: "More filters",
    searchButton: "Search jobs",
    hiringNow: "Hiring now",
    verifiedEmployersAria: "Verified employers",
    jobsHeading: "New jobs",
    liveTag: "Live listings",
    featuredFirst: "Featured jobs always come first.",
    featured: "Featured",
    postedOn: "Posted {date}",
    sortHomeLabel: "Sort results",
    sortOptions: [
      { value: "recent", label: "Newest" },
      { value: "salary", label: "Highest salary" },
      { value: "title", label: "Job title" },
    ],
    allJobs: "See all jobs",
    noJobsYet: "No open roles available right now.",
    employersSliderKicker: "Verified companies",
    employersHeading: "Employers hiring now",
    showing: "Showing {from}-{to} / {total} companies",
    pause: "Pause motion",
    play: "Resume motion",
    previous: "Previous companies",
    next: "Next companies",
    carousel: "carousel",
    openingOne: "1 open position",
    openings: "{n} open positions",
    viewCompany: "View company",
    swipeHint: "Swipe for more",
    employersPolicy: "Only verified employers with open jobs are shown.",
    employersAll: "See all companies",
    companyLogo: "{name} logo",
    advertisement: "Advertisement",
    adsHeading: "Hiring partners",
    fromPlatform: "From LàmViệc360",
    platformHeading: "Tools",
    opensNewTab: "opens in a new tab",
    houseCards: [
      {
        label: "From LàmViệc360",
        headline: "Put your brand in front of candidates.",
        text: "Post jobs and present your employer brand on LàmViệc360.",
        link: "For employers",
        external: true,
      },
      {
        label: "From LàmViệc360",
        headline: "Build your profile, apply in one click.",
        text: "Create a free job seeker account to track applications and get tailored role recommendations.",
        link: "Create free profile",
        href: "/register",
      },
      {
        label: "From LàmViệc360",
        headline: "Prepare smarter with AI Interview Prep.",
        text: "Practice role-specific questions before meeting the hiring team.",
        link: "Explore AI Interview Prep",
        href: "/ai-interview-prep",
      },
    ],
    platformTools: [
      { label: "From LàmViệc360", title: "For employers", external: true },
      { label: "From LàmViệc360", title: "Find jobs by skills", href: "/jobs" },
      { label: "From LàmViệc360", title: "Career resources", href: "/resources" },
    ],
    eventsKicker: "Monthly events",
    eventsHeading: (month, year) =>
      `Events in ${
        [
          "January",
          "February",
          "March",
          "April",
          "May",
          "June",
          "July",
          "August",
          "September",
          "October",
          "November",
          "December",
        ][month - 1] || "November"
      } ${year}`,
    eventsSubtitle: "Seminars, webinars and exhibitions for job seekers and employers",
    eventsNote: "Event details are on the organizer's own page and open in a new tab.",
    eventsEmpty: "No events this month. Please check back later.",
    viewDetails: "View details",
    employersKicker: "For employers",
    employersPanelTitle: "Hire the right people.",
    employersPanelText: "Recruit across Vietnam. Manage applications in one place.",
    postJob: "Post a job",
    employersImageAlt: "Two HR specialists reviewing candidate profiles at an oak table",
    employerSteps: [
      ["Register your company", "Approval in 1–2 business days."],
      ["Post a job", "Listings go live after approval."],
      ["Follow candidates", "Update stages, add notes and reply."],
    ],
    languageButtonLabel: "Language: English",
    languageMenuLabel: "Language",
    footerNotice: "© LàmViệc360. Connecting talent with opportunities across Vietnam.",
    backHome: "Back to the homepage",
    resultsTitle: "Search results",
    resultsCount: "Showing {from}-{to} of {total} matching jobs",
    titleLabel: "Job title",
    titlePlaceholder: "e.g. Frontend, Accountant",
    salaryFromLabel: "Salary from (VND)",
    salaryToLabel: "Salary to (VND)",
    applyFilters: "Apply filters",
    clearFilters: "Clear filters",
    filters: "Filters",
    workModeLabel: "Work mode",
    workModeAll: "All work modes",
    experienceLabel: "Experience",
    experienceAll: "Any experience",
    companyLabel: "Company",
    companyAll: "All companies",
    resultsEmpty: "No matching jobs found. Try removing some filters or changing the keyword.",
    pageOf: "Page {page} / {pages}",
    previousPage: "Previous page",
    nextPage: "Next page",
    pagination: "Pagination",
    resultsCap: "Showing live, verified open roles across LàmViệc360.",
    applied: "Applied",
    saveJob: "Save job",
    unsaveJob: "Unsave job",
    saved: "Saved",
    loginToSave: "Please log in to save jobs.",
    jobSaved: "Job saved",
    jobUnsaved: "Removed from saved jobs",
    resumeTitle: "Get job recommendations from your resume",
    resumeSubtitle: "Add your resume to see the jobs that fit your skills.",
    resumeUpload: "Upload resume",
    resumeReplace: "Choose another file",
    resumeAdded: "{name} added",
    resumeMatchesTitle: "Matches for you",
    resumeNoMatches: "No jobs match the skills from your resume or profile yet.",
    resumeMatchLabel: "{percent}% match",
    resumeHint: "Matches use skills extracted from your uploaded resume and profile.",
    companiesKicker: "Companies",
    companiesTitle: "Explore employers",
    companiesDesc: "See verified companies, their culture and the roles they are hiring for.",
    searchCompaniesLabel: "Search by company name or industry",
    onlyHiringNow: "Only companies hiring now",
    verifiedOnlyLabel: "Verified companies only",
    companiesCount: "{count} companies",
    loadingCompanies: "Loading companies...",
    noCompanyFound: "No company found",
    noCompanyFoundDesc: "Try different words or clear filters.",
    verifiedBadge: "Verified",
    noOpenPositions: "No open positions",
    verifiedCompanyKicker: "Verified company",
    unverifiedCompanyKicker: "Company profile",
    aboutTab: "About",
    cultureTab: "Culture",
    benefitsTab: "Benefits",
    contactTab: "Contact",
    aboutCompanyLabel: "About the company",
    openPositionsHeading: "Open positions",
    noOpenPositionsCompany: "No positions are open right now.",
  },
};

export const OFFER_GUIDE_DATE = "2026-11-05";

export const OFFER_GUIDE = {
  en: {
    title: "How to read a job offer in Vietnam",
    label: "Guide",
    dateLabel: "5 Nov 2026",
    deck: "The salary figure is only one part of an offer. Before you accept, find out what you will actually be paid, when insurance starts and what happens during probation. Use this guide to compare terms and ask for anything missing in writing.",
    caption: "Two hiring team members review a candidate profile at a desk.",
    credit: "Illustration",
    read: "Read the guide",
    intro:
      "When an offer arrives, read it alongside the job posting and your notes from the interview. Check the legal name of the employer, where you will work, your start date and who you will report to. Then ask for the draft employment contract and any policies it refers to. The offer email gives you a summary. The contract and its appendices show how the employer plans to record the terms.",
    sections: [
      {
        title: "Start with how the salary is quoted",
        paragraphs: [
          "A gross salary is the amount before employee deductions. Net pay is the amount you receive after deductions. An offer of VND 25 million gross per month and one of VND 25 million net per month use different bases. Ask payroll for a sample calculation that identifies the base salary, fixed allowances, employee insurance contributions and any personal income tax withheld. Ask which assumptions could change your take-home pay. For example, ask whether the estimate assumes a full month of work and whether the first payment will be prorated.",
          "Compare guaranteed monthly pay separately from bonuses or commissions. If a bonus depends on individual targets or company results, ask how it is calculated and when it is paid. Check whether any advertised annual amount includes the bonus, allowances or a payment that depends on working until a certain date.",
        ],
      },
      {
        title: "Check probation and insurance together",
        paragraphs: [
          "Ask for the dates, pay, assessment criteria and decision date for probation. The Labour Code sets different maximum probation periods depending on the role. It also requires probation pay to be at least 85 percent of the wage for that job. Ask whether probation is part of the employment contract or covered by a separate agreement, and confirm what will happen to your pay and contract when you pass.",
          "Ask payroll which compulsory insurance schemes apply to your contract and when contributions begin. Request the salary basis used for contributions and ask where you can check that they have been recorded. If the offer also lists private health cover, check its start date, scope and any waiting period separately. Ask for the policy summary if you will rely on that benefit.",
        ],
      },
      {
        title: "Read the schedule and exit terms",
        paragraphs: [
          "Confirm normal weekly hours, days off and the location for each shift. If the job includes evening calls, weekend shifts or peak-season overtime, ask how hours are recorded and approved and how overtime pay is calculated. For a hybrid role, ask how many days on site are required and who can change that schedule.",
          "Check whether the contract is fixed-term or indefinite. The required notice for resignation can depend on the contract term, the occupation and the circumstances of departure. Check the applicable rule before agreeing to a start date with a new employer. Ask who receives written notice and how final pay, equipment and handover are handled.",
          "Before accepting, write a short email listing the points you and the recruiter agreed to. Ask for an updated offer or draft contract if a term differs. Keep the final documents and compare them again before you sign, especially if the starting date, pay or work location has changed. If the company refers to a policy without attaching it, ask for the version that will apply on your start date and keep it with the offer.",
        ],
      },
    ],
    pullQuote:
      "A sample payslip can tell you more about what you will receive than the salary line in an offer.",
    checklistTitle: "What to check before you accept",
    checklist: [
      {
        label: "Salary basis",
        text: "Confirm gross or net, the pay period and which allowances are guaranteed.",
      },
      {
        label: "Probation terms",
        text: "Record the dates, pay, assessment criteria and when you will receive a decision.",
      },
      {
        label: "Insurance",
        text: "Confirm the applicable schemes, the start date and the contribution basis.",
      },
      {
        label: "Working hours and overtime",
        text: "Check your schedule, days off, approval process and overtime pay.",
      },
      {
        label: "Notice period",
        text: "Check the rule for your contract and how to give written notice.",
      },
    ],
    sourcesLabel: "Official references",
    labourCode: "Vietnam Labour Code (45/2019/QH14)",
    insuranceLaw: "Law on Social Insurance (41/2024/QH15)",
  },
  vi: {
    title: "Cách đọc một lời mời làm việc tại Việt Nam",
    label: "Hướng dẫn",
    dateLabel: "5 thg 11, 2026",
    deck: "Mức lương chỉ là một phần của lời mời. Trước khi nhận việc, hãy hỏi số tiền thực nhận, ngày bắt đầu đóng bảo hiểm và điều kiện thử việc. Dùng hướng dẫn này để đối chiếu các điều khoản và xin xác nhận bằng văn bản.",
    caption: "Hai chuyên viên tuyển dụng cùng xem hồ sơ ứng viên tại bàn làm việc.",
    credit: "Ảnh minh họa",
    read: "Đọc hướng dẫn",
    intro:
      "Khi nhận được lời mời, hãy đối chiếu nội dung với tin tuyển dụng và những gì đã trao đổi trong buổi phỏng vấn. Kiểm tra tên pháp lý của công ty, địa điểm làm việc, ngày bắt đầu và người quản lý trực tiếp. Sau đó, xin bản dự thảo hợp đồng và các quy chế được dẫn chiếu. Đọc cả phụ lục để biết các thỏa thuận sẽ được ghi nhận thế nào.",
    sections: [
      {
        title: "Xác định mức lương được ghi theo cách nào",
        paragraphs: [
          "Lương gross là số tiền trước các khoản khấu trừ của người lao động. Lương net là số tiền thực nhận sau khấu trừ. Hai lời mời cùng ghi 25 triệu đồng mỗi tháng có thể khác nhau nếu một bên ghi gross và bên kia ghi net. Hãy xin bảng tính mẫu thể hiện tiền lương, phụ cấp cố định, phần bảo hiểm bạn phải đóng và thuế thu nhập cá nhân được khấu trừ.",
          "Khi so sánh hai lời mời, hãy tách thu nhập cố định khỏi thưởng và hoa hồng. Nếu khoản thưởng phụ thuộc vào chỉ tiêu cá nhân hoặc kết quả kinh doanh, hãy hỏi cách tính, kỳ trả và điều kiện nhận. Kiểm tra xem con số thu nhập cả năm có bao gồm khoản thưởng chỉ trả khi bạn còn làm việc vào một ngày nhất định hay không.",
        ],
      },
      {
        title: "Đọc cùng lúc điều khoản thử việc và bảo hiểm",
        paragraphs: [
          "Hỏi ngày bắt đầu và kết thúc thử việc, mức lương, tiêu chí đánh giá và thời điểm thông báo kết quả. Bộ luật Lao động quy định giới hạn thời gian thử việc theo từng nhóm công việc. Tiền lương thử việc ít nhất bằng 85% mức lương của công việc đó. Hỏi nội dung thử việc nằm trong hợp đồng lao động hay trong thỏa thuận riêng, và xác nhận mức lương sau khi đạt yêu cầu.",
          "Hỏi bộ phận phụ trách tiền lương về các chế độ bảo hiểm bắt buộc áp dụng cho hợp đồng của bạn, thời điểm tham gia và mức lương làm căn cứ đóng. Hỏi cách kiểm tra quá trình đóng. Nếu có bảo hiểm sức khỏe bổ sung, đề nghị cung cấp phạm vi chi trả, ngày hiệu lực và thời gian chờ của gói bảo hiểm đó.",
        ],
      },
      {
        title: "Kiểm tra lịch làm việc và điều kiện nghỉ việc",
        paragraphs: [
          "Xác nhận số giờ làm việc mỗi tuần, ngày nghỉ và nơi làm việc. Nếu công việc có ca tối, ca cuối tuần hoặc làm thêm vào mùa cao điểm, hãy hỏi cách ghi nhận, phê duyệt và tính tiền làm thêm. Với công việc kết hợp từ xa và tại văn phòng, hãy hỏi số ngày phải có mặt và ai được thay đổi lịch.",
          "Kiểm tra loại hợp đồng và thời hạn báo trước khi nghỉ việc. Thời hạn này có thể phụ thuộc vào loại hợp đồng, ngành nghề và tình huống chấm dứt. Kiểm tra quy định áp dụng trước khi hẹn ngày bắt đầu với công ty mới. Khi đã thống nhất các điều khoản, đề nghị cập nhật bản dự thảo và giữ bản có chữ ký của hai bên. Nếu lịch hoặc nơi làm việc thay đổi so với buổi phỏng vấn, hãy hỏi ai có quyền điều chỉnh và họ sẽ báo trước cho bạn bằng cách nào.",
        ],
      },
    ],
    pullQuote:
      "Bảng tính lương mẫu cho bạn thấy số tiền có thể thực nhận mỗi kỳ trả lương.",
    checklistTitle: "Năm điều cần kiểm tra trước khi nhận việc",
    checklist: [
      {
        label: "Cơ sở tính lương",
        text: "Xác nhận gross hay net, kỳ trả lương và các khoản phụ cấp cố định.",
      },
      {
        label: "Điều kiện thử việc",
        text: "Ghi lại thời gian, tiền lương, tiêu chí và ngày báo kết quả.",
      },
      {
        label: "Bảo hiểm",
        text: "Xác định chế độ tham gia, ngày bắt đầu và căn cứ đóng.",
      },
      {
        label: "Giờ làm và làm thêm",
        text: "Kiểm tra lịch, ngày nghỉ, cách duyệt và tiền làm thêm.",
      },
      {
        label: "Thời hạn báo trước",
        text: "Kiểm tra quy định và cách gửi thông báo bằng văn bản.",
      },
    ],
    sourcesLabel: "Văn bản tham khảo",
    labourCode: "Bộ luật Lao động (45/2019/QH14)",
    insuranceLaw: "Luật Bảo hiểm xã hội (41/2024/QH15)",
  },
};
