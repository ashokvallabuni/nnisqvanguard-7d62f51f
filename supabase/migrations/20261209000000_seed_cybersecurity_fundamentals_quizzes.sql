-- ============================================================
-- Migration: Seed missing assessments for Cybersecurity Fundamentals
-- Migration ID: 20261209000000_seed_cybersecurity_fundamentals_quizzes.sql
-- Idempotent, Additive — preserves all existing quizzes and attempts
-- ============================================================

DO $$
DECLARE
  v_mod_id uuid;
BEGIN
  -- 1. kali-setup
  SELECT m.id INTO v_mod_id
  FROM public.modules m
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = 'cybersecurity-fundamentals' AND m.slug = 'kali-setup'
  LIMIT 1;

  IF v_mod_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.quizzes WHERE module_id = v_mod_id) THEN
    INSERT INTO public.quizzes (module_id, question, options, correct_option, explanation, sort_order)
    VALUES (
      v_mod_id,
      'Why should penetration testing labs such as Kali Linux be run inside an isolated virtual network?',
      '["To prevent unauthorized scanning or exploitation traffic from reaching production or external networks", "To bypass operating system updates", "To disable all local firewall logging", "To increase public internet bandwidth"]'::jsonb,
      0,
      'Isolating security testing environments prevents accidental impact on production infrastructure and ensures all testing stays strictly within authorized scope.',
      1
    );
  END IF;

  -- 2. ethical-hacking
  SELECT m.id INTO v_mod_id
  FROM public.modules m
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = 'cybersecurity-fundamentals' AND m.slug = 'ethical-hacking'
  LIMIT 1;

  IF v_mod_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.quizzes WHERE module_id = v_mod_id) THEN
    INSERT INTO public.quizzes (module_id, question, options, correct_option, explanation, sort_order)
    VALUES (
      v_mod_id,
      'What is the mandatory prerequisite before conducting any active reconnaissance or ethical hacking engagement?',
      '["Written authorization defining explicit scope and rules of engagement", "Publishing findings on social media first", "Running automated exploit scanners against all subnets", "Disabling endpoint monitoring without notice"]'::jsonb,
      0,
      'Ethical hacking requires formal written authorization and a clearly defined scope (Rules of Engagement) prior to any active testing.',
      1
    );
  END IF;

  -- 3. sql-injection
  SELECT m.id INTO v_mod_id
  FROM public.modules m
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = 'cybersecurity-fundamentals' AND m.slug = 'sql-injection'
  LIMIT 1;

  IF v_mod_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.quizzes WHERE module_id = v_mod_id) THEN
    INSERT INTO public.quizzes (module_id, question, options, correct_option, explanation, sort_order)
    VALUES (
      v_mod_id,
      'Which primary defensive control prevents SQL Injection vulnerabilities in application database queries?',
      '["Parameterized queries (prepared statements) with strict input validation", "Hiding database error messages only on the frontend", "Encoding SQL strings with Base64 before concatenation", "Disabling HTTPS on internal API routes"]'::jsonb,
      0,
      'Parameterized queries separate SQL code from user-supplied data so input can never alter query structure.',
      1
    );
  END IF;

  -- 4. vuln-scanning
  SELECT m.id INTO v_mod_id
  FROM public.modules m
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = 'cybersecurity-fundamentals' AND m.slug = 'vuln-scanning'
  LIMIT 1;

  IF v_mod_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.quizzes WHERE module_id = v_mod_id) THEN
    INSERT INTO public.quizzes (module_id, question, options, correct_option, explanation, sort_order)
    VALUES (
      v_mod_id,
      'After running an automated vulnerability scan, what is the critical next step before initiating remediation?',
      '["Validate findings to eliminate false positives and prioritize by exploitability and asset criticality", "Immediately reboot every server in the organization", "Ignore medium and high CVEs if no patch exists", "Share raw unredacted scan output publicly"]'::jsonb,
      0,
      'Triage and validation eliminate false positives and ensure teams prioritize critical, exploitable vulnerabilities on high-value assets first.',
      1
    );
  END IF;

  -- 5. auth-systems
  SELECT m.id INTO v_mod_id
  FROM public.modules m
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = 'cybersecurity-fundamentals' AND m.slug = 'auth-systems'
  LIMIT 1;

  IF v_mod_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.quizzes WHERE module_id = v_mod_id) THEN
    INSERT INTO public.quizzes (module_id, question, options, correct_option, explanation, sort_order)
    VALUES (
      v_mod_id,
      'Which combination provides the strongest defense against credential stuffing and password-reuse attacks?',
      '["Phishing-resistant multi-factor authentication (MFA), salted adaptive password hashing, and rate limiting", "Enforcing 6-character alphanumeric passwords rotated weekly", "Storing plaintext passwords in an encrypted ZIP archive", "Allowing unlimited login attempts per IP address"]'::jsonb,
      0,
      'MFA blocks stolen-password replay, adaptive hashing (Argon2/bcrypt) protects stored credentials, and rate limiting throttles automated stuffing.',
      1
    );
  END IF;

  -- 6. attack-sims
  SELECT m.id INTO v_mod_id
  FROM public.modules m
  JOIN public.courses c ON c.id = m.course_id
  WHERE c.slug = 'cybersecurity-fundamentals' AND m.slug = 'attack-sims'
  LIMIT 1;

  IF v_mod_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.quizzes WHERE module_id = v_mod_id) THEN
    INSERT INTO public.quizzes (module_id, question, options, correct_option, explanation, sort_order)
    VALUES (
      v_mod_id,
      'What is the primary operational goal of purple-team attack simulations in a SOC environment?',
      '["Measure detection coverage, tune SIEM alerting rules, and close defensive telemetry gaps", "Disable SIEM alerts during peak business hours", "Replace incident response playbooks with ad-hoc actions", "Eliminate the need for network segmentation"]'::jsonb,
      0,
      'Attack simulations validate real-world adversary techniques (e.g., MITRE ATT&CK) against SOC detections to measurably improve telemetry and response.',
      1
    );
  END IF;
END $$;
