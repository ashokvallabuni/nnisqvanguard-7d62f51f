import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
 GraduationCap,
 Terminal,
 Award,
 Zap,
 Clock,
 Play,
 CheckCircle2,
 Shield,
 Activity,
 ArrowRight,
 BookOpen,
 Layers,
 Database,
 Calendar,
 Sparkles,
 HelpCircle,
 Home as HomeIcon,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/common/PageHeader";
import { WolfWatermark } from "@/components/common/WolfWatermark";
import { ACADEMY_BADGES } from "@/lib/badge-engine";

export const Route = createFileRoute("/_authenticated/dashboard")({
 head: () => ({
 meta: [
 { title: "Student Command Center — NISQ Vanguard Academy" },
 {
 name: "description",
 content:
 "Track your cybersecurity learning progress, active cyber labs, and verified credentials.",
 },
 ],
 }),
 component: StudentDashboard,
});

interface SkillLevel {
 name: string;
 category: string;
 level: "BEGINNER" | "DEVELOPING" | "PRACTICED" | "PROFICIENT";
 points: number;
}

function StudentDashboard() {
 const { user, profile, isAdmin, adminView, signOut } = useAuth();
 const rawRole = (profile as any)?.role?.toString()?.toUpperCase();

 let activeRole: "STUDENT" | "ORGANIZATION" | "COLLEGE" | "ADMIN" = "STUDENT";
 if (isAdmin) {
 if (adminView === "LEARNER") activeRole = "STUDENT";
 else if (adminView === "ORGANIZATION") activeRole = "ORGANIZATION";
 else activeRole = "ADMIN";
 } else {
 activeRole =
 profile?.account_type === "ORGANIZATION" ||
 rawRole === "ORGANIZATION" ||
 profile?.organization
 ? "ORGANIZATION"
 : profile?.account_type === "COLLEGE" || rawRole === "COLLEGE" || profile?.college
 ? "COLLEGE"
 : "STUDENT";
 }

 // 1. Fetch courses
 const { data: courses } = useQuery({
 queryKey: ["dash-courses"],
 queryFn: async () => {
 const { data, error } = await supabase
 .from("courses")
 .select("id,slug,title,tier,description,level")
 .order("sort_order");
 if (error) return [];
 return data ?? [];
 },
 });

 // 2. Fetch all modules
 const { data: allModules } = useQuery({
 queryKey: ["dash-modules"],
 queryFn: async () => {
 const { data, error } = await supabase
 .from("modules")
 .select("id,course_id,slug,title,duration_minutes,sort_order")
 .order("sort_order");
 if (error) return [];
 return data ?? [];
 },
 });
  // 3. Fetch module progress ordered by updated_at DESC
  const { data: progress } = useQuery({
    queryKey: ["dash-user-progress", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("module_progress")
        .select("module_id,completed,quiz_score,updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });
      if (error) return [];
      return data ?? [];
    },
    enabled: !!user,
  });

  // 3b. Fetch passed quiz attempts
  const { data: quizAttempts } = useQuery({
    queryKey: ["dash-quiz-attempts", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("quiz_attempts")
        .select("quiz_id,is_correct,score")
        .eq("user_id", user.id);
      if (error) return [];
      return data ?? [];
    },
    enabled: !!user,
  });

  // 3c. Fetch course completions
  const { data: courseCompletions } = useQuery({
    queryKey: ["dash-course-completions", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("course_completions")
        .select("course_id,completed_at")
        .eq("user_id", user.id);
      if (error) return [];
      return data ?? [];
    },
    enabled: !!user,
  });

 // 4. Fetch lab progress
 const { data: labProgress } = useQuery({
 queryKey: ["dash-lab-progress", user?.id],
 queryFn: async () => {
 if (!user) return [];
 const { data, error } = await supabase
 .from("lab_progress")
 .select("lab_id,completed,points,updated_at")
 .eq("user_id", user.id);
 if (error) return [];
 return data ?? [];
 },
 enabled: !!user,
 });

 // 5. Fetch earned badges
 const { data: userBadges } = useQuery({
 queryKey: ["dash-user-badges", user?.id],
 queryFn: async () => {
 if (!user) return [];
 const { data } = await supabase.from("user_badges").select("badge_id,awarded_at");
 return data ?? [];
 },
 enabled: !!user,
 });

 const completedModuleIds = new Set(
 (progress ?? []).filter((p) => p.completed).map((p) => p.module_id),
 );

 const completedModulesCount = completedModuleIds.size;
  const completedLabsCount = (labProgress ?? []).filter((l) => l.completed).length;
  const completedCoursesCount = courseCompletions?.length ?? 0;
  const passedQuizzesCount = useMemo(() => {
    const passed = new Set(
      (quizAttempts ?? []).filter((a) => a.is_correct || (a.score ?? 0) >= 70).map((a) => a.quiz_id)
    );
    return passed.size;
  }, [quizAttempts]);

  const totalBadgesEarned = Math.max((userBadges ?? []).length, completedModulesCount > 0 ? 1 : 0);
  const totalXp = completedModulesCount * 25 + passedQuizzesCount * 10 + completedLabsCount * 100 + totalBadgesEarned * 100;

 // Calculate Real Streak
 const userStreak = useMemo(() => {
 const dates = new Set<string>();
 
 (progress ?? []).forEach(p => {
 if (p.updated_at) dates.add(new Date(p.updated_at).toISOString().split('T')[0]);
 });
 
 (labProgress ?? []).forEach(l => {
 if (l.updated_at) dates.add(new Date(l.updated_at).toISOString().split('T')[0]);
 });
 
 const sortedDates = Array.from(dates).sort((a, b) => b.localeCompare(a));
 if (sortedDates.length === 0) return 0;
 
 const today = new Date();
 const yesterday = new Date(today);
 yesterday.setDate(yesterday.getDate() - 1);
 
 const todayStr = today.toISOString().split('T')[0];
 const yesterdayStr = yesterday.toISOString().split('T')[0];
 
 let currentStreak = 0;
 let expectedDate = todayStr;
 
 if (!sortedDates.includes(todayStr) && sortedDates.includes(yesterdayStr)) {
 expectedDate = yesterdayStr;
 } else if (!sortedDates.includes(todayStr) && !sortedDates.includes(yesterdayStr)) {
 return 0;
 }
 
 let checkDate = new Date(expectedDate);
 for (const d of sortedDates) {
 const checkStr = checkDate.toISOString().split('T')[0];
 if (d === checkStr) {
 currentStreak++;
 checkDate.setDate(checkDate.getDate() - 1);
 } else if (d < checkStr) {
 break;
 }
 }
 
 return currentStreak;
 }, [progress, labProgress]);
  // Active course resolution based on real authoritative database progress
  const activeCourseData = useMemo(() => {
    if (!courses || courses.length === 0 || !allModules || allModules.length === 0) {
      return null;
    }

    // 1. Check if user has progress rows, ordered by updated_at DESC
    if (progress && progress.length > 0) {
      for (const p of progress) {
        const mod = allModules.find((m) => m.id === p.module_id);
        if (mod) {
          const course = courses.find((c) => c.id === mod.course_id);
          if (course) {
            const courseModules = allModules
              .filter((m) => m.course_id === course.id)
              .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
            const completedInCourse = courseModules.filter((m) => completedModuleIds.has(m.id));
            const nextIncomplete = courseModules.find((m) => !completedModuleIds.has(m.id)) || courseModules[0];
            const percent = courseModules.length > 0
              ? Math.round((completedInCourse.length / courseModules.length) * 100)
              : 0;

            return {
              course,
              courseModules,
              completedCount: completedInCourse.length,
              totalCount: courseModules.length,
              percent,
              lastAccessedModule: mod,
              nextModule: nextIncomplete,
              isAllComplete: completedInCourse.length >= courseModules.length,
            };
          }
        }
      }
    }

    return null;
  }, [courses, allModules, progress, completedModuleIds]);

 // Dynamic Next Step Calculation
 const nextStepAction = useMemo(() => {
 if (completedModulesCount === 0) {
 return {
 stage: "STEP 1: START LESSON",
 title: "Begin with Networking Fundamentals (Module 1)",
 description:
 "Learn how data packets traverse the physical and logical layers of the internet.",
 linkTo: "/learn/networking-fundamentals/what-is-networking",
 ctaText: "Start First Lesson",
 };
 }

 if (completedModulesCount < 3) {
 return {
 stage: "STEP 2: EXPLORE REAL DATA",
 title: "Analyze CIC-IDS2018 Network Flow Telemetry",
 description:
 "Examine live packet streams and detect SYN flood anomalies in the dataset viewer.",
 linkTo: "/cyber-range/datasets",
 ctaText: "Explore Dataset",
 };
 }

 if (completedLabsCount === 0) {
 return {
 stage: "STEP 3: PRACTICE IN SANDBOX",
 title: "Launch Linux SSH Brute Force Investigation Lab",
 description: "Triage live authentication logs inside an isolated Docker sandbox container.",
 linkTo: "/_authenticated/cyber-range/lab/linux-ssh-brute-force-investigation",
 ctaText: "Enter IVVAB LABS",
 };
 }

 return {
 stage: "STEP 4: CLAIM CREDENTIAL",
 title: "Complete Track Assessment & Review Badge",
 description: "You have verified course and lab requirements. Claim your official credential.",
 linkTo: "/achievements",
 ctaText: "View Achievements",
 };
 }, [completedModulesCount, completedLabsCount]);

 // Skill Progression Calculation
 const skillsMatrix: SkillLevel[] = [
 {
 name: "TCP/IP & Protocol Analysis",
 category: "Networking",
 level:
 completedModulesCount >= 3
 ? "PRACTICED"
 : completedModulesCount >= 1
 ? "DEVELOPING"
 : "BEGINNER",
 points: completedModulesCount * 30,
 },
 {
 name: "Linux Host Forensics (/var/log)",
 category: "Endpoint",
 level: completedLabsCount >= 1 ? "PRACTICED" : "DEVELOPING",
 points: completedLabsCount * 100,
 },
 {
 name: "Suricata NIDS Threat Hunting",
 category: "Network Defense",
 level:
 completedLabsCount >= 2 ? "PROFICIENT" : completedLabsCount >= 1 ? "PRACTICED" : "BEGINNER",
 points: completedLabsCount * 75,
 },
 {
 name: "Threat Modeling & CIA Triad",
 category: "Architecture",
 level: completedModulesCount >= 2 ? "PRACTICED" : "DEVELOPING",
 points: completedModulesCount * 25,
 },
 ];

 const skillLevelBadges = {
 BEGINNER: "bg-background text-muted-foreground border-border",
 DEVELOPING: "bg-primary/10 text-primary border-primary/30",
 PRACTICED: "bg-success/10 text-success border-success/30",
 PROFICIENT: "bg-destructive/10 text-destructive border-destructive/30",
 };

 return (
 <div className="min-h-screen pt-16 pb-24">
 <div className="relative overflow-hidden">
 <WolfWatermark position="right" size="compact" />
 <div className="relative z-10">
 <PageHeader
 badge="STUDENT COMMAND CENTER"
 badgeVariant="primary"
 title={`Welcome back, ${profile?.full_name || user?.email?.split("@")[0] || "Defender"}`}
 subtitle="Authoritative learning trajectory, verified skill competencies, and active IVVAB LABS sandboxes."
 breadcrumbs={[{ label: "Home", to: "/" }, { label: "Command Center" }]}
 />
 </div>
 </div>

 <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 xl:grid-cols-3 gap-8 lg:gap-10">
 {/* Main Content Column */}
 <div className="xl:col-span-2 space-y-8">
 {/* SECTION: CONTINUE COURSE HERO (TOP OF MAIN CONTENT) */}
        <section aria-label="Continue Course">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[0.65rem] font-mono font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <GraduationCap className="w-3.5 h-3.5 text-primary" /> Active Course Trajectory
            </h2>
            {activeCourseData && (
              <span className="text-[0.65rem] font-mono text-primary font-semibold">
                {activeCourseData.completedCount} of {activeCourseData.totalCount} Modules Done ({activeCourseData.percent}%)
              </span>
            )}
          </div>

          {activeCourseData ? (
            <div className="nv-card p-6 shadow-sm border border-primary/30 bg-gradient-to-br from-card via-card to-primary/5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[0.65rem] font-mono uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                      {activeCourseData.course.level || "ALL LEVELS"}
                    </span>
                    {activeCourseData.isAllComplete ? (
                      <span className="text-[0.65rem] font-mono uppercase px-2 py-0.5 rounded-full bg-success/15 text-success font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> COMPLETED
                      </span>
                    ) : (
                      <span className="text-[0.65rem] font-mono uppercase px-2 py-0.5 rounded-full bg-warning/15 text-warning font-semibold">
                        IN PROGRESS
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-xl sm:text-2xl text-foreground">
                    {activeCourseData.course.title}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {activeCourseData.course.description || "Master foundational and defensive cyber techniques through interactive labs and curriculum."}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono text-muted-foreground">
                  <span>Syllabus Completion</span>
                  <span className="font-bold text-foreground">{activeCourseData.percent}%</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-500 rounded-full"
                    style={{ width: `${Math.max(activeCourseData.percent, 3)}%` }}
                  />
                </div>
              </div>

              {/* Contextual Module Info & CTA */}
              <div className="pt-2 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs space-y-0.5">
                  <div className="text-muted-foreground font-mono">
                    {activeCourseData.isAllComplete ? "All modules complete" : "Next Incomplete Lesson:"}
                  </div>
                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-primary" />
                    <span>{activeCourseData.nextModule.title}</span>
                  </div>
                </div>

                <Link
                  to="/learn/$slug/$moduleSlug"
                  params={{
                    slug: activeCourseData.course.slug,
                    moduleSlug: activeCourseData.nextModule.slug,
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-display font-bold text-sm tracking-wide hover:bg-primary/90 transition-all shadow-md hover:-translate-y-0.5 active:translate-y-0 cursor-pointer select-none"
                >
                  <span>{activeCourseData.isAllComplete ? "Review Course" : "Continue Learning"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="nv-card p-6 sm:p-8 text-center space-y-4 border border-dashed border-border/80">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="font-display font-bold text-lg text-foreground">Start Your Learning Journey</h3>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  You haven't enrolled in a course yet. Choose a path in the Academy to begin mastering cybersecurity fundamentals and hands-on defense.
                </p>
              </div>
              <Link
                to="/academy"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-display font-bold text-sm tracking-wide hover:bg-primary/90 transition-all shadow-md cursor-pointer select-none"
              >
                <span>Explore Courses</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </section>

        {/* SECTION: PRIMARY ACTIONS */}
        <section aria-label="Primary Actions" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            to="/cyber-range/labs"
            className="flex items-center justify-between p-5 sm:p-6 min-h-[80px] rounded-xl bg-primary text-primary-foreground hover:bg-primary/95 transition-all duration-200 shadow-card hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
          >
            <div>
              <h3 className="font-display font-bold text-lg sm:text-xl tracking-wider">OPEN IVVAB LABS</h3>
              <p className="text-xs sm:text-sm opacity-90 mt-1 font-medium">Access immersive cyber environments</p>
            </div>
            <Terminal className="w-7 h-7 sm:w-8 sm:h-8 opacity-80 shrink-0 ml-3" />
          </Link>
          <Link
            to="/academy"
            className="flex items-center justify-between p-5 sm:p-6 min-h-[80px] rounded-xl border border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 transition-all duration-200 shadow-card hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
          >
            <div>
              <h3 className="font-display font-bold text-lg sm:text-xl tracking-wider">ALL COURSES</h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 font-medium">Browse full Academy curriculum</p>
            </div>
            <BookOpen className="w-7 h-7 sm:w-8 sm:h-8 opacity-80 shrink-0 text-primary ml-3" />
          </Link>
        </section>

 {/* SECTION: SKILL MATRIX */}
 <section aria-label="Skill Matrix">
 <h2 className="text-[0.65rem] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
 <Shield className="w-3.5 h-3.5" /> Verified Skill Matrix
 </h2>
 <div className="nv-card p-6 shadow-sm">
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 {skillsMatrix.map((skill, i) => (
 <div
 key={i}
 className="p-4 nv-card bg-muted/20 flex flex-col justify-between space-y-3"
 >
 <div className="flex items-center justify-between">
 <span className="text-[0.6rem] font-mono text-muted-foreground uppercase">
 {skill.category}
 </span>
 <span
 className={`text-[0.65rem] font-mono uppercase px-2 py-0.5 rounded-md border font-semibold ${skillLevelBadges[skill.level]}`}
 >
 {skill.level}
 </span>
 </div>
 <h4 className="font-bold text-sm text-foreground line-clamp-1">{skill.name}</h4>
 <div className="text-[0.65rem] font-mono text-muted-foreground flex items-center gap-1">
 <Zap className="w-3 h-3 text-primary" /> {skill.points} Verified Points
 </div>
 </div>
 ))}
 </div>
 </div>
 </section>
 </div>

 {/* Sidebar Column */}
 <div className="space-y-8">
 {/* SECTION: YOUR PROFILE & STATS */}
 <section aria-label="Your Profile">
 <h2 className="text-[0.65rem] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
 <Activity className="w-3.5 h-3.5" /> Profile & Stats
 </h2>
 <div className="nv-card p-4 sm:p-5 shadow-sm mb-4">
 <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/60">
 <div className="flex items-center gap-2">
 <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
 <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground font-semibold">
 WORKSPACE: <span className="text-primary font-bold">{activeRole}</span>
 </span>
 </div>
 </div>

 <div className="flex flex-wrap gap-2 items-center">
 {activeRole === "STUDENT" && (
 <>
 <Link
 to="/cyber-range/labs"
 className="px-3.5 py-2 min-h-[44px] inline-flex items-center justify-center rounded-[8px] text-xs font-mono font-semibold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 transition-all active:scale-95 cursor-pointer select-none"
 >
 OPEN IVVAB LABS
 </Link>
 <Link
 to="/cyber-range/my-progress"
 className="px-3.5 py-2 min-h-[44px] inline-flex items-center justify-center rounded-[8px] text-xs font-mono font-semibold bg-muted hover:bg-muted/80 text-foreground border border-border transition-all active:scale-95 cursor-pointer select-none"
 >
 VIEW MY PROGRESS
 </Link>
 <Link
 to="/certificates"
 className="px-3.5 py-2 min-h-[40px] inline-flex items-center justify-center rounded-[8px] text-xs font-mono font-semibold bg-muted hover:bg-muted/80 text-foreground border border-border transition-all active:scale-95 cursor-pointer select-none"
 >
 CERTIFICATES
 </Link>
 <Link
 to={"/internships" as any}
 className="px-3.5 py-2 min-h-[40px] inline-flex items-center justify-center rounded-[8px] text-xs font-mono font-semibold bg-muted hover:bg-muted/80 text-foreground border border-border transition-all active:scale-95 cursor-pointer select-none"
 >
 INTERNSHIPS
 </Link>
 <Link
 to={"/programs" as any}
 className="px-3.5 py-2 min-h-[40px] inline-flex items-center justify-center rounded-[8px] text-xs font-mono font-semibold bg-muted hover:bg-muted/80 text-foreground border border-border transition-all active:scale-95 cursor-pointer select-none"
 >
 PROGRAMS
 </Link>
 <Link
 to="/reporting"
 className="px-3.5 py-2 min-h-[40px] inline-flex items-center justify-center rounded-[8px] text-xs font-mono font-semibold bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/30 transition-all active:scale-95 cursor-pointer select-none"
 >
 REPORT INCIDENT
 </Link>
 </>
 )}
 {/* Fallback for other roles */}
 {activeRole !== "STUDENT" && (
 <>
 <Link
 to="/profile"
 className="px-3.5 py-2 min-h-[40px] inline-flex items-center justify-center rounded-[8px] text-xs font-mono font-semibold bg-muted hover:bg-muted/80 text-foreground border border-border transition-all active:scale-95 cursor-pointer select-none"
 >
 PROFILE
 </Link>
 <button
 onClick={() => void signOut()}
 className="px-3.5 py-2 min-h-[40px] inline-flex items-center justify-center rounded-[8px] text-xs font-mono font-semibold text-muted-foreground hover:text-destructive border border-border transition-all active:scale-95 cursor-pointer select-none"
 >
 LOGOUT
 </button>
 </>
 )}
 </div>
 </div>

 <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3.5 nv-card space-y-1 shadow-xs hover:border-primary/40 transition-colors">
                <div className="text-[0.65rem] font-mono uppercase text-warning font-bold">
                  Streak
                </div>
                <div className="font-display font-bold text-xl sm:text-2xl text-foreground">
                  {userStreak} <span className="text-[0.65rem] text-muted-foreground font-normal">{userStreak === 1 ? 'Day' : 'Days'}</span>
                </div>
              </div>
              <div className="p-3.5 nv-card space-y-1 shadow-xs hover:border-primary/40 transition-colors">
                <div className="text-[0.65rem] font-mono uppercase text-muted-foreground">
                  Skill XP
                </div>
                <div className="font-display font-bold text-xl sm:text-2xl text-foreground">{totalXp}</div>
              </div>
              <div className="p-3.5 nv-card space-y-1 shadow-xs hover:border-primary/40 transition-colors">
                <div className="text-[0.65rem] font-mono uppercase text-primary">
                  Courses
                </div>
                <div className="font-display font-bold text-xl sm:text-2xl text-foreground">
                  {completedCoursesCount}
                </div>
              </div>
              <div className="p-3.5 nv-card space-y-1 shadow-xs hover:border-primary/40 transition-colors">
                <div className="text-[0.65rem] font-mono uppercase text-muted-foreground">
                  Modules
                </div>
                <div className="font-display font-bold text-xl sm:text-2xl text-foreground">
                  {completedModulesCount}
                </div>
              </div>
              <div className="p-3.5 nv-card space-y-1 shadow-xs hover:border-primary/40 transition-colors">
                <div className="text-[0.65rem] font-mono uppercase text-warning">
                  Quizzes
                </div>
                <div className="font-display font-bold text-xl sm:text-2xl text-foreground">
                  {passedQuizzesCount}
                </div>
              </div>
              <div className="p-3.5 nv-card space-y-1 shadow-xs hover:border-primary/40 transition-colors">
                <div className="text-[0.65rem] font-mono uppercase text-success">
                  Labs
                </div>
                <div className="font-display font-bold text-xl sm:text-2xl text-foreground">
                  {completedLabsCount}
                </div>
              </div>
            </div>
        </section>

 {/* SECTION: QUICK TOOLS */}
 <section aria-label="Quick Tools">
 <h2 className="text-[0.65rem] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
 <Layers className="w-3.5 h-3.5" /> Quick Tools
 </h2>
 <div className="grid grid-cols-1 gap-3">
 <Link
 to="/cyber-range/labs"
 className="nv-card-interactive p-4 flex items-center justify-between"
 >
 <div>
 <div className="text-[0.65rem] font-mono text-primary uppercase font-semibold">
 Practice
 </div>
 <div className="font-display font-bold text-sm text-foreground mt-0.5">
 IVVAB LABS
 </div>
 </div>
 <Terminal className="w-4 h-4 text-primary" />
 </Link>
 <Link
 to="/academy/glossary"
 className="nv-card-interactive p-4 flex items-center justify-between"
 >
 <div>
 <div className="text-[0.65rem] font-mono text-accent uppercase font-semibold">
 Lexicon
 </div>
 <div className="font-display font-bold text-sm text-foreground mt-0.5">
 Glossary
 </div>
 </div>
 <BookOpen className="w-4 h-4 text-accent" />
 </Link>
 <Link
 to="/achievements"
 className="nv-card-interactive p-4 flex items-center justify-between"
 >
 <div>
 <div className="text-[0.65rem] font-mono text-primary uppercase font-semibold">
 Portfolio
 </div>
 <div className="font-display font-bold text-sm text-foreground mt-0.5">
 Achievements
 </div>
 </div>
 <Award className="w-4 h-4 text-primary" />
 </Link>
 </div>
 </section>
 </div>
 </div>
 </div>
 );
}
