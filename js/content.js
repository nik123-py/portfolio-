/* Everything the site says lives here. Edit this file to update the portfolio. */
const CONTENT = {
  links: [
    ['github', 'https://github.com/nik123-py'],
    ['linkedin', 'https://linkedin.com/in/nikhilesh-sharma-629b84329'],
  ],
  email: '05nikhileshsharma@gmail.com',

  // Shown in the bottom bar.
  stats: [
    ['CGPA', '9.36'],
    ['CTF, team', 'top 30'],
    ['HackTheBox', 'top 500'],
  ],

  // Bars on the whoami page: label, section it opens, start, end (null = ongoing). Months as YYYY-MM.
  // The axis starts in January 2026; earlier starts just need any earlier month.
  timeline: [
    ['B.Tech CSE, SRMIST', 'whoami', '2024-07', '2028-06'],
    ['Futurix C-TECH', 'experience', '2025-06', null],
    ['ART-AI', 'art-ai', '2026-01', '2026-04'],
    ['Apollo Tyres', 'experience', '2026-04', '2026-09'],
    ['AuthWho', 'authwho', '2026-09', null],
    ['Capsule Vertical', 'experience', '2026-09', null],
    ['FraudShield', 'fraudshield', '2026-10', '2026-10'],
    ['IIT (BHU) Varanasi', 'experience', '2026-12', null],
  ],

  // One stop on the route per section, in order. `figure` names a live figure in js/figures.js.
  sections: [
    {
      id: 'whoami', cmd: 'whoami', title: 'Nikhilesh Sharma', figure: 'timeline',
      text: [
        'Third-year computer science undergraduate working on offensive security and machine learning. I build things that attack systems and things that notice the attack.',
        'So far that means a red-teaming agent trained with reinforcement learning, continuous behavioural authentication for web sessions, and a fraud detector that runs at the moment of booking. I also play CTFs competitively.',
      ],
      facts: [
        ['studying', 'B.Tech Computer Science and Engineering, SRMIST Chennai, 2024 to 2028'],
        ['now', 'Research intern at IIT (BHU) Varanasi, C# developer at Capsule Vertical'],
        ['based in', 'Bangalore, India'],
      ],
    },
    {
      id: 'authwho', cmd: 'cat projects/authwho.md', title: 'AuthWho', figure: 'authwho',
      sub: 'Continuous behavioural biometric authentication. Sep 2026 to present.',
      link: ['source on github', 'https://github.com/nik123-py/AuthWho'],
      points: [
        'Keeps verifying who is behind a logged-in web session from typing rhythm and pointer movement.',
        'Reacts in proportion: monitor, ask for a one-time code, or end the session.',
        'Records timing only, never key contents.',
        'Fused anomaly detectors reach 6.3% EER (ROC-AUC 0.98) on a synthetic 25-user cohort, at 0.9 ms per window.',
      ],
      stack: 'Python, FastAPI, TypeScript, React, Redis, PostgreSQL, scikit-learn, Docker',
    },
    {
      id: 'art-ai', cmd: 'cat projects/art-ai.md', title: 'ART-AI', figure: 'agent',
      sub: 'Autonomous red teaming with reinforcement learning. Jan to Apr 2026.',
      link: ['source on github', 'https://github.com/nik123-py/Autonomous-Red-Teaming-AI'],
      points: [
        'A Q-learning agent that learns attack paths from live outcomes, inside a sandboxed Docker lab.',
        'Exploit-DB CVE intelligence shapes the rewards, so known vectors are tried first.',
        'Turns one-off pentesting into continuous red teaming: scan, exploit and attack cycles rerun every 10 to 20 minutes with no manual trigger, covering 10 vulnerability classes.',
      ],
      stack: 'Python, FastAPI, PyTorch, Q-learning, React, SQLite, Docker',
    },
    {
      id: 'fraudshield', cmd: 'cat projects/fraudshield.md', title: 'FraudShield', figure: 'gate',
      sub: 'Booking-time fraud detection for parcel carriers. Team project, Oct 2026.',
      link: ['source on github', 'https://github.com/krrishpandey/fraud-shield'],
      points: [
        'Flags stolen carrier accounts at the moment of booking. LightGBM reached PR-AUC 0.78 on 100K real bookings.',
        'We red-teamed our own model, then added a passkey step-up for the account owner.',
        'A deployment gate blocked a retrained model when its false positives rose from 0.51% to 2.48%.',
      ],
      stack: 'Python, LightGBM, PyTorch, FastAPI, React, TypeScript, WebAuthn',
    },
    {
      id: 'more', cmd: 'ls projects/more', title: 'Also built',
      facts: [
        ['The Sentinel', 'An explainable phishing classifier, built with BERT and SHAP.'],
        ['RailSense', 'A rail monitoring pipeline on Kafka and Spark that responds in under 50 ms.'],
      ],
    },
    {
      id: 'experience', cmd: 'cat experience.log', title: 'Experience', figure: 'signals',
      jobs: [
        ['IIT (BHU) Varanasi', 'Research intern, Department of CSE, with Dr. Tanima Dutta', 'Dec 2026 to present', [
          'Robust unsupervised domain adaptation: implementing and reproducing CAM+SPLR (AAAI-25, Dr. Soni and Dr. Dutta) on the PACS benchmark.',
          'Extending its robustness evaluation with AutoAttack and adaptive attacks, and studying pseudo-label poisoning as an attack on robust UDA.',
        ]],
        ['Capsule Vertical LLP', 'C# developer', 'Sep 2026 to present', [
          'Developing C# software for a large enterprise client under NDA.',
        ]],
        ['Apollo Tyres Ltd.', 'R&D project trainee', 'Apr to Sep 2026', [
          'Cut raw road-load data processing from 4 days of manual work in FAMOS to 30 minutes, with an automated Python pipeline for signal alignment, filtering and feature extraction.',
          'Fused wheel force transducer, IMU and GPS data into a Tyre Duty Cycle Dashboard, using Random Forest and LSTM models to classify road surfaces and predict tyre fatigue life.',
        ]],
        ['Futurix C-TECH Association, SRMIST', 'Sponsorship and business development lead', '2025 to present', [
          'Secured INR 1.2 lakh in sponsorship end to end. 38 tailored proposals closed two partnerships under formal MoUs.',
        ]],
      ],
    },
    {
      id: 'research', cmd: 'cat research.md', title: 'Independent security research',
      facts: [
        ['Bug bounty', 'Testing for cross-tenant BOLA and IDOR flaws in a multi-tenant SaaS identity provider.'],
        ['Android', 'Pentest of a production automotive app (Flutter, ARM64 AOT), with Dart snapshot analysis.'],
      ],
    },
    {
      id: 'ctf', cmd: 'cat wins.txt', title: 'CTFs and awards', figure: 'flags', figureLast: true,
      facts: [
        ['Global CTF', 'Top 30 worldwide, with team Pookie Bear'],
        ['HackTheBox', 'Top 500'],
        ['InCTF', 'Competed at Nationals'],
        ['IIT Madras', 'Runner-up, Design Blitz Hackathon, E-Summit 2026'],
        ['SRMIST', 'Runner-up, Webathon'],
        ['Certified', 'OCI 2025 AI Foundations Associate. HackTheBox Academy Linux Fundamentals.'],
      ],
    },
    {
      id: 'stack', cmd: 'tree stack', title: 'Stack',
      facts: [
        ['Security', 'Penetration testing, reverse engineering, threat modelling, Burp Suite, Nmap, Metasploit, Ghidra'],
        ['ML', 'PyTorch, scikit-learn, LightGBM, BERT, GRU, LSTM, Random Forest, Isolation Forest, Q-learning, SHAP'],
        ['Systems', 'FastAPI, React, Node.js, Spring Boot, PostgreSQL, Redis, Kafka, Spark, HDFS, Docker, Kubernetes, Linux'],
        ['Languages', 'Python, C#, C, C++, Java, TypeScript, JavaScript, SQL, x86 Assembly'],
      ],
    },
    {
      id: 'contact', cmd: 'cat contact', title: 'Get in touch', contact: true,
      text: ['For security work, ML research, internships or a CTF team, email is the quickest way to reach me.'],
    },
  ],

  // Reachable, but not on the route. Found with `ls -a` or by guessing the address.
  hidden: [
    {
      id: 'vault', cmd: 'cat .vault', title: 'You should not be here',
      text: [
        'This page is not linked anywhere, and nothing checked whether you were allowed to open it. That is broken access control, the same family of bug as the BOLA and IDOR flaws I test for.',
        'Take this with you: nik{who_checked_your_id}',
      ],
    },
  ],

  // The site-wide CTF. `check` is an FNV-1a hash of the flag.
  flags: [
    { id: 'crypto', name: 'One byte', hint: 'One byte, used on every character. You already know how a flag starts.', hex: '444341515e434743444d755e4f4646597545447553455f57', check: 492296556 },
    { id: 'recon', name: 'Read the wall', hint: 'The code on the intro is real. One comment in it is not about code. Your pointer is a torch.', check: 2619729005 },
    { id: 'access', name: 'Not on the map', hint: 'Not every section is on the route. The command line lists hidden files the usual way.', check: 3752718749 },
    { id: 'race', name: 'Beat the machine', hint: 'Race the agent on the art-ai page, and win.', check: 1781621045 },
  ],
};
