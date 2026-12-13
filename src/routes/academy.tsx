import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import {
  GraduationCap,
  Sparkles,
  Shield,
  Search,
  X,
  Cpu,
  RefreshCw,
} from "lucide-react";
import { getCourseImage } from "@/data/course-images";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/common/PageHeader";
import { WolfWatermark } from "@/components/common/WolfWatermark";
import { useIvvabChat } from "@/lib/ivvab-chat";
import { CourseCard, type CourseData } from "@/components/academy/CourseCard";
import { GridSkeleton } from "@/components/common/SkeletonLoaders";
import { getLockedComingSoonCoursesStatic } from "@/lib/course-accessibility";

type DivisionKey = "ai" | "cybersecurity";

export const Route = createFileRoute("/academy")({
  validateSearch: (search: Record<string, unknown>): { phase?: DivisionKey } => {
    const raw = typeof search.phase === "string" ? search.phase.toLowerCase() : undefined;
    if (raw === "ai" || raw === "cybersecurity") {
      return { phase: raw };
    }
    return {};
  },
  head: () => ({
    meta: [
      { title: "NISQ Vanguard Academy — AI & Cybersecurity Learning Platform" },
      {
        name: "description",
        content:
          "Master Artificial Intelligence & Emerging Technologies or Cybersecurity & Defence Technologies through structured modules, real telemetry, and hands-on IVVAB LABS.",
      },
    ],
  }),
  component: AcademyPage,
});

function AcademyPage() {
  const { user, isAdmin, adminView, hasAllCourseAccess, allowedCourseSlugs } = useAuth();
  const { openIvvab } = useIvvabChat();
  const navigate = useNavigate();
  const search = Route.useSearch();

  const [selectedDivision, setSelectedDivision] = useState<DivisionKey>(
    search.phase ?? "cybersecurity",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLevel, setSelectedLevel] = useState<string>("all");

  // Keep state synced when URL search param changes (e.g. back/forward or deep link)
  const activeDivision: DivisionKey = search.phase ?? selectedDivision;
  const showAllCourses = isAdmin && adminView !== "LEARNER";
  const unlockAllCourses = showAllCourses || hasAllCourseAccess;
  const isRestrictedAgenticUser =
    (user?.email ?? "").trim().toLowerCase() === "mslalith95@gmail.com";

  // 1. Fetch learning phases metadata (non-fatal if empty)
  const { data: phases } = useQuery({
    queryKey: ["academy-phases"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_phases")
        .select("id,slug,name,description,sort_order")
        .order("sort_order");
      if (error) {
        console.warn("[academy] learning_phases query error:", error);
        return [];
      }
      return data ?? [];
    },
  });

  // 2. Fetch Cybersecurity & Defence Technologies courses
  const {
    data: cyberCourses,
    isLoading: cyberLoading,
    isError: cyberError,
    error: cyberErrorObj,
    refetch: refetchCyber,
  } = useQuery({
    queryKey: ["academy-cyber-courses", isAdmin, adminView],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("id,slug,title,description,level,tier,sort_order,status,is_test,phase_id")
        .order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });

  // 3. Fetch Cybersecurity modules (non-fatal)
  const { data: cyberModules } = useQuery({
    queryKey: ["academy-modules-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("modules")
        .select("id,course_id,slug,title,difficulty,duration_minutes,tags");
      if (error) {
        console.warn("[academy] modules query error:", error);
        return [];
      }
      return data ?? [];
    },
  });

  // 4. Fetch AI & Emerging Technologies normalized courses
  const {
    data: aiCoursesRaw,
    isLoading: aiLoading,
    isError: aiError,
    error: aiErrorObj,
    refetch: refetchAi,
  } = useQuery({
    queryKey: ["academy-ai-courses", user?.id ?? "anon"],
    queryFn: async () => {
      const [coursesRes, modulesRes, lessonsRes] = await Promise.all([
        supabase
          .from("academy_courses")
          .select("id,slug,title,description,level,duration,learning_objectives,thumbnail_url,display_order")
          .eq("is_published", true)
          .eq("is_available", true)
          .order("display_order"),
        supabase.from("academy_modules").select("id,course_id"),
        user
          ? supabase.from("academy_lessons").select("id,module_id").eq("is_published", true)
          : Promise.resolve({ data: [], error: null }),
      ]);

      if (coursesRes.error) throw coursesRes.error;
      if (modulesRes.error) {
        console.warn("[academy] academy_modules query warning:", modulesRes.error);
      }
      if (lessonsRes.error) {
        console.warn("[academy] academy_lessons query warning:", lessonsRes.error);
      }

      const modulesList = modulesRes.data ?? [];
      const lessonsList = lessonsRes.data ?? [];
      const moduleToCourse = new Map(modulesList.map((m) => [m.id, m.course_id]));
      const moduleCounts = new Map<string, number>();
      const lessonCounts = new Map<string, number>();

      for (const mod of modulesList) {
        moduleCounts.set(mod.course_id, (moduleCounts.get(mod.course_id) ?? 0) + 1);
      }
      for (const lesson of lessonsList) {
        const cId = moduleToCourse.get(lesson.module_id);
        if (cId) lessonCounts.set(cId, (lessonCounts.get(cId) ?? 0) + 1);
      }

      return (coursesRes.data ?? []).map((c) => ({
        ...c,
        module_count: moduleCounts.get(c.id) ?? 0,
        lesson_count: lessonCounts.get(c.id) ?? 0,
      }));
    },
  });

  // 5. Fetch authenticated student progress across BOTH divisions
  const { data: userModuleProgress } = useQuery({
    queryKey: ["academy-user-progress", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("module_progress")
        .select("module_id,completed")
        .eq("user_id", user.id);
      if (error) {
        console.warn("[academy] module_progress warning:", error);
        return [];
      }
      return data ?? [];
    },
    enabled: !!user,
  });

  const { data: userAiProgress } = useQuery({
    queryKey: ["academy-ai-progress", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("academy_learning_progress")
        .select("course_id,lesson_id,completion_status")
        .eq("user_id", user.id);
      if (error) {
        console.warn("[academy] academy_learning_progress warning:", error);
        return [];
      }
      return data ?? [];
    },
    enabled: !!user,
  });

  // Build Cybersecurity catalog cards
  const cyberCourseCards: CourseData[] = useMemo(() => {
    const completedSet = new Set(
      (userModuleProgress ?? []).filter((p) => p.completed).map((p) => p.module_id),
    );
    const aiPhaseId = phases?.find((p) => p.slug === "ai")?.id;

    const visibleRows = (cyberCourses ?? []).filter((c) => {
      if (aiPhaseId && c.phase_id === aiPhaseId) return false;
      if (showAllCourses) return true;
      if (c.is_test || c.slug?.startsWith("zz-")) return false;
      return true;
    });

    const dbCards: CourseData[] = visibleRows.map((c) => {
      const courseModules = (cyberModules ?? []).filter((m) => m.course_id === c.id);
      const completedCourseModules = courseModules.filter((m) => completedSet.has(m.id));
      const progressPercent = courseModules.length
        ? Math.round((completedCourseModules.length / courseModules.length) * 100)
        : 0;
      const durationSum = courseModules.reduce((acc, m) => acc + (m.duration_minutes || 20), 0);
      const allTags = Array.from(new Set(courseModules.flatMap((m) => m.tags || [])));

      const statusNorm = (c.status || "").trim().toLowerCase();
      const isPublished =
        statusNorm === "published" || statusNorm === "public" || statusNorm === "live";
      const isExplicitlyGranted = allowedCourseSlugs.includes(c.slug);
      const isLocked = !unlockAllCourses && !isExplicitlyGranted && !isPublished;

      return {
        id: c.id,
        title: c.title,
        slug: c.slug,
        summary: c.description || "Master core defensive and threat analysis competencies.",
        level: c.level || "beginner",
        category: c.tier === "paid" ? "Specialization" : "Cybersecurity & Defence",
        duration_hours: Math.max(1, Math.round(durationSum / 60)),
        tags: allTags.length > 0 ? allTags : ["Security", "Defense", "Telemetry"],
        module_count: courseModules.length || 5,
        progress_percent: progressPercent,
        isLocked,
        comingSoon: isLocked && statusNorm !== "archived",
        imageUrl: getCourseImage(c.slug),
      };
    });

    dbCards.sort((a, b) => Number(!!a.isLocked) - Number(!!b.isLocked));

    const existingSlugs = new Set(dbCards.map((c) => c.slug));
    const lockedStatic = getLockedComingSoonCoursesStatic()
      .filter((lc) => !existingSlugs.has(lc.slug))
      .map((lc) =>
        unlockAllCourses || allowedCourseSlugs.includes(lc.slug)
          ? { ...lc, isLocked: false as const, comingSoon: false as const }
          : lc,
      );

    return [...dbCards, ...lockedStatic];
  }, [
    cyberCourses,
    cyberModules,
    userModuleProgress,
    phases,
    showAllCourses,
    unlockAllCourses,
    allowedCourseSlugs,
  ]);

  // Build AI & Emerging Technologies catalog cards
  const aiCourseCards: CourseData[] = useMemo(() => {
    const completedLessonsByCourse = new Map<string, number>();
    for (const row of userAiProgress ?? []) {
      if (row.completion_status === "completed") {
        completedLessonsByCourse.set(
          row.course_id,
          (completedLessonsByCourse.get(row.course_id) ?? 0) + 1,
        );
      }
    }

    return (aiCoursesRaw ?? [])
      .filter((c) => !(isRestrictedAgenticUser && c.slug === "agentic-ai"))
      .map((c) => {
        const doneLessons = completedLessonsByCourse.get(c.id) ?? 0;
        const totalLessons = c.lesson_count || 0;
        const progressPercent =
          totalLessons > 0 ? Math.min(100, Math.round((doneLessons / totalLessons) * 100)) : 0;

        return {
          id: c.id,
          title: c.title,
          slug: c.slug,
          summary:
            c.description ||
            "Structured AI engineering curriculum with practical exercises and assessments.",
          level: c.level || "beginner",
          category: "AI & Emerging Technologies",
          duration_hours: Math.max(1, Math.round((c.duration || 180) / 60)),
          tags: ["AI", c.level || "Beginner", `${c.module_count || 4} Modules`],
          module_count: c.module_count || 4,
          lesson_count: totalLessons || undefined,
          progress_percent: progressPercent,
          isLocked: false,
          comingSoon: false,
          imageUrl: c.thumbnail_url || getCourseImage(c.slug),
        };
      });
  }, [aiCoursesRaw, userAiProgress, isRestrictedAgenticUser]);

  const activeCatalog = activeDivision === "ai" ? aiCourseCards : cyberCourseCards;
  const isCatalogLoading = activeDivision === "ai" ? aiLoading : cyberLoading;
  const isCatalogError = activeDivision === "ai" ? aiError : cyberError;
  const catalogErrorMsg =
    activeDivision === "ai"
      ? (aiErrorObj as Error | null)?.message
      : (cyberErrorObj as Error | null)?.message;

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeCatalog.filter((c) => {
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.tags?.some((t) => t.toLowerCase().includes(q));

      const matchesLevel =
        selectedLevel === "all" || c.level.toLowerCase() === selectedLevel.toLowerCase();

      return matchesSearch && matchesLevel;
    });
  }, [activeCatalog, searchQuery, selectedLevel]);

  const handleSelectDivision = (div: DivisionKey) => {
    setSelectedDivision(div);
    setSelectedLevel("all");
    void navigate({ to: "/academy", search: { phase: div }, replace: true });
  };

  const aiPhaseMeta = phases?.find((p) => p.slug === "ai");
  const cyberPhaseMeta = phases?.find((p) => p.slug === "cybersecurity");
  const publishedCyberCount = cyberCourseCards.filter((c) => !c.isLocked).length;

  return (
    <div className="min-h-screen pb-12 academy-theme overflow-x-clip">
      <style>{`
        .academy-theme {
          --course-card-bg: #FFFFFF;
          --course-card-border: #E2E8F0;
          --course-title: #0F172A;
          --course-text: #475569;
          --course-btn-bg: #1E3A5F;
          --course-btn-hover: #152C4A;
          --course-btn-text: #FFFFFF;
        }
        :root[data-theme="dark"] .academy-theme {
          --course-card-bg: #0F172A;
          --course-card-border: #1E293B;
          --course-title: #F8FAFC;
          --course-text: #94A3B8;
          --course-btn-bg: #2B5B84;
          --course-btn-hover: #1E3A5F;
          --course-btn-text: #FFFFFF;
        }
      `}</style>

      <div className="relative overflow-hidden">
        <WolfWatermark position="right" size="section" />
        <div className="relative z-10">
          <PageHeader
            badge="NISQ VANGUARD ACADEMY"
            badgeVariant="primary"
            title="Structured Cybersecurity & AI Engineering Academy"
            subtitle="Develop operational mastery by understanding how systems behave, analyzing real evidence, and validating skills through structured modules and IVVAB LABS."
            breadcrumbs={[{ label: "Home", to: "/" }, { label: "Academy" }]}
            action={
              <button
                type="button"
                onClick={() =>
                  openIvvab("Which course in NISQ Vanguard Academy do you recommend for my background?")
                }
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-[8px] border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-mono font-semibold transition-all active:scale-[0.98] cursor-pointer shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>ASK IVVAB AI</span>
              </button>
            }
          />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-10 space-y-8 sm:space-y-10">
        {/* SECTION 1: LEARNING DIVISIONS (SEPARATE AI & CYBERSECURITY CATALOGS) */}
        <section aria-label="Learning Divisions">
          <div className="mb-3 sm:mb-4">
            <span className="text-[0.65rem] font-mono font-bold uppercase tracking-widest text-primary">
              SELECT DIVISION
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground mt-0.5">
              Learning Divisions
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Division 1: AI & Emerging Technologies */}
            <button
              type="button"
              aria-pressed={activeDivision === "ai"}
              onClick={() => handleSelectDivision("ai")}
              className={`w-full text-left p-5 sm:p-6 rounded-2xl border transition-all duration-200 cursor-pointer active:scale-[0.99] min-h-[120px] flex flex-col justify-between gap-3 ${activeDivision === "ai"
                ? "border-primary bg-primary/10 shadow-md ring-1 ring-primary/30"
                : "border-border bg-card hover:border-primary/50 hover:bg-muted/30"
                }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
                    <Cpu className="w-3.5 h-3.5 shrink-0" />
                    DIVISION 01
                  </span>
                  <h3 className="font-display font-bold text-lg sm:text-xl text-foreground leading-snug">
                    {aiPhaseMeta?.name || "AI & Emerging Technologies"}
                  </h3>
                </div>
                {activeDivision === "ai" && (
                  <span className="shrink-0 text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {aiPhaseMeta?.description ||
                  "Build foundations in artificial intelligence, machine learning, data pipelines, and applied engineering."}
              </p>
              <div className="text-[11px] font-mono text-primary font-semibold">
                {aiCourseCards.length} Published Courses Available
              </div>
            </button>

            {/* Division 2: Cybersecurity & Defence Technologies */}
            <button
              type="button"
              aria-pressed={activeDivision === "cybersecurity"}
              onClick={() => handleSelectDivision("cybersecurity")}
              className={`w-full text-left p-5 sm:p-6 rounded-2xl border transition-all duration-200 cursor-pointer active:scale-[0.99] min-h-[120px] flex flex-col justify-between gap-3 ${activeDivision === "cybersecurity"
                ? "border-primary bg-primary/10 shadow-md ring-1 ring-primary/30"
                : "border-border bg-card hover:border-primary/50 hover:bg-muted/30"
                }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
                    <Shield className="w-3.5 h-3.5 shrink-0" />
                    DIVISION 02
                  </span>
                  <h3 className="font-display font-bold text-lg sm:text-xl text-foreground leading-snug">
                    {cyberPhaseMeta?.name || "Cybersecurity & Defence Technologies"}
                  </h3>
                </div>
                {activeDivision === "cybersecurity" && (
                  <span className="shrink-0 text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {cyberPhaseMeta?.description ||
                  "Master security foundations, defensive operations, network telemetry, and IVVAB LABS investigations."}
              </p>
              <div className="text-[11px] font-mono text-primary font-semibold">
                {publishedCyberCount} Active Courses · {cyberCourseCards.length} Total Track Catalog
              </div>
            </button>
          </div>
        </section>

        {/* SECTION 2: AVAILABLE COURSES (IMMEDIATELY BELOW DIVISIONS) */}
        <section aria-label="Available Courses" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-border pb-4">
            <div>
              <span className="text-[0.65rem] font-mono font-bold uppercase tracking-widest text-primary">
                AVAILABLE COURSES
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-0.5">
                {activeDivision === "ai"
                  ? "AI & Emerging Technologies"
                  : "Cybersecurity & Defence Technologies"}
              </h2>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              Showing {filteredCourses.length} of {activeCatalog.length} courses
            </span>
          </div>

          {/* Search & Level Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
            <div className="relative w-full sm:flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="Search courses, modules, or topics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search courses"
                className="w-full pl-9 pr-9 min-h-[44px] text-sm rounded-[10px] border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all shadow-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors cursor-pointer"
                  aria-label="Clear search query"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Filter by difficulty level"
              className="flex items-center gap-1 rounded-[10px] border border-border bg-card p-1 shadow-xs w-full sm:w-auto overflow-x-auto no-scrollbar"
            >
              {["all", "beginner", "intermediate", "advanced"].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`flex-1 sm:flex-initial px-3 min-h-[40px] rounded-lg text-xs font-semibold capitalize transition-all whitespace-nowrap cursor-pointer select-none active:scale-95 flex items-center justify-center ${selectedLevel === lvl
                    ? "bg-primary text-primary-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Catalog Content */}
          {isCatalogLoading ? (
            <GridSkeleton count={6} />
          ) : isCatalogError ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-8 sm:p-12 text-center space-y-4">
              <Shield className="w-10 h-10 text-destructive mx-auto" />
              <h3 className="font-semibold text-foreground">Unable to Load Courses</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                {catalogErrorMsg || "Unable to connect to the curriculum database right now."}
              </p>
              <button
                type="button"
                onClick={() =>
                  void (activeDivision === "ai" ? refetchAi() : refetchCyber())
                }
                className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg bg-primary text-primary-foreground text-xs font-mono font-semibold cursor-pointer hover:bg-primary/90 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Connection
              </button>
            </div>
          ) : activeCatalog.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-10 text-center space-y-3">
              <GraduationCap className="w-10 h-10 text-muted-foreground mx-auto" />
              <h3 className="font-semibold text-foreground">No courses published in this division</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Check the other division or return shortly as new modules are released.
              </p>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-10 text-center space-y-3">
              <GraduationCap className="w-10 h-10 text-muted-foreground mx-auto" />
              <h3 className="font-semibold text-foreground">No courses match your filter</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Try adjusting your search keywords or resetting the level filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedLevel("all");
                }}
                className="inline-flex items-center px-4 min-h-[44px] rounded-lg border border-primary/40 text-xs font-mono font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
              {filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} progress={course.progress_percent} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
