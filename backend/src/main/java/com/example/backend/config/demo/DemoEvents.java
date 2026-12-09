package com.example.backend.config.demo;

import java.util.List;

/**
 * The 12 demo events. Times are described relatively (live anchor, day offset, session offsets)
 * and resolved against the clock when seeding, so the states are right whenever the stack starts.
 *
 * <p>A question is written "question|answer 1|answer 2|answer 3": the answers are the pool the
 * demo participants draw from.</p>
 */
final class DemoEvents {

    enum TimeState { LIVE, UPCOMING, PAST }

    record Session(int offsetMinutes, int durationMinutes, String title, String speaker) {
    }

    /** Who runs the event: indexes into the company's managers and organizers. */
    record Staff(int company, int manager, List<Integer> organizers) {
    }

    record Content(String title, String category, String location, String description,
            List<String> objectives, String formTitle, List<String> questions) {
    }

    /**
     * LIVE events start {@code anchorMinutes} before now; the others start on day
     * {@code dayOffset} from today at {@code startHour}. Session offsets count from the start.
     */
    record Timing(TimeState state, int dayOffset, int startHour, int anchorMinutes,
            int durationMinutes, List<Session> sessions) {
    }

    record Crowd(int capacity, int pending, int confirmed, int rejected, int checkInPercent) {
    }

    record EventSpec(Staff staff, Content content, Timing timing, Crowd crowd) {
    }

    // Shared shape of a live event: two finished sessions, one running at "now", two later.
    private static List<Session> liveSessions(String s1, String p1, String s2, String p2,
            String s3, String p3, String s4, String p4, String s5, String p5) {
        return List.of(
                new Session(0, 50, s1, p1), new Session(60, 50, s2, p2),
                new Session(120, 70, s3, p3), new Session(200, 50, s4, p4),
                new Session(260, 50, s5, p5));
    }

    private static final List<EventSpec> ALL = List.of(
            // ---- LIVE ----
            new EventSpec(new Staff(0, 0, List.of(0, 1)),
                    new Content("Hackathon IA Tunis", "Technologie", "Pôle technologique, Ariana",
                            "A one-day hackathon where teams of four build a working prototype that uses "
                                    + "artificial intelligence to solve a local problem, from agriculture to public transport.",
                            List.of("Build a prototype|Each team ships a working demo before the closing session.",
                                    "Meet mentors|Engineers coach every team throughout the day.",
                                    "Win incubation support|The best project gets a two-month incubation slot."),
                            "Hackathon registration",
                            List.of("What is your main technical skill?|Backend development|Data science and machine learning|Front-end and design",
                                    "Do you already have a team?|Yes, a complete team|Partly, we need one more member|No, please match me with a team",
                                    "Which tools do you plan to use?|Python and notebooks|JavaScript and a hosted API|No-code tools",
                                    "What do you expect to take away from the day?|Hands-on experience and new contacts|A prototype to show employers|Feedback from experienced mentors")),
                    new Timing(TimeState.LIVE, 0, 0, 150, 330, liveSessions(
                            "Opening and challenge briefing", "Speaker: Sami Jebali, Atlas Labs",
                            "Team formation and idea pitches", "Facilitator: Rania Mekki",
                            "Mentored build sprint", "Mentors: the Atlas Labs engineering team",
                            "Technical office hours", "Speaker: Dr. Hela Marzouki, applied AI researcher",
                            "Final demos and jury", "Jury: Atlas Labs team and guest founders")),
                    new Crowd(60, 2, 20, 2, 80)),
            new EventSpec(new Staff(1, 0, List.of(0, 1)),
                    new Content("Forum de l'entrepreneuriat", "Entrepreneuriat", "Salle des conférences, Sfax",
                            "A full-day forum bringing young founders, investors and mentors together to talk "
                                    + "funding, markets and the first steps of a venture.",
                            List.of("Learn from founders|Hear what worked, and what did not.",
                                    "Understand funding|Compare grants, loans and equity options.",
                                    "Grow your network|Meet people who can open doors for your project."),
                            "Forum participation form",
                            List.of("Which stage is your project at?|Just an idea|Prototype or pilot|Already earning revenue",
                                    "What would you like to learn the most?|How to find funding|How to validate a market|How to build a team",
                                    "Are you a student or a professional?|Student|Employee|Self-employed")),
                    new Timing(TimeState.LIVE, 0, 0, 140, 330, liveSessions(
                            "Welcome and keynote", "Speaker: Hichem Kammoun, Club Sfax Entrepreneurs",
                            "Panel: financing a first venture", "Panel of three founders and a business angel",
                            "Workshop: business model canvas", "Coach: Nadia Chaabane",
                            "Founder stories", "Speakers: three regional founders",
                            "Closing and networking", "Hosts: the Club Sfax team")),
                    new Crowd(80, 0, 25, 3, 75)),
            new EventSpec(new Staff(3, 0, List.of(0, 1)),
                    new Content("Festival de court-métrage", "Culture", "Maison de la Culture, Sousse",
                            "Three days of the festival condensed into one evening programme: short fiction, "
                                    + "documentaries and meetings with the directors.",
                            List.of("Discover new voices|Short films from emerging Tunisian directors.",
                                    "Meet the directors|Live question and answer sessions after the screenings.",
                                    "Celebrate cinema|An awards ceremony closes the programme."),
                            "Festival ticket request",
                            List.of("Which film genre do you prefer?|Drama|Documentary|Animation",
                                    "Will you attend with a group?|Alone|With friends|With family",
                                    "How did you hear about the festival?|Social media|A friend|My school or university")),
                    new Timing(TimeState.LIVE, 0, 0, 160, 330, liveSessions(
                            "Opening ceremony", "Host: Emna Rekik, Association Jasmin Culture",
                            "Screening block 1: fiction", "Six short fiction films",
                            "Meet the directors", "Moderator: Yosr Mansouri",
                            "Screening block 2: documentary", "Four short documentaries",
                            "Awards and closing", "Jury of film students and critics")),
                    new Crowd(100, 3, 18, 1, 70)),
            // ---- UPCOMING ----
            new EventSpec(new Staff(0, 0, List.of(0, 1)),
                    new Content("Startup Demo Day", "Entrepreneuriat", "Technopôle, Sousse",
                            "Eight early-stage startups present their product to investors and the public "
                                    + "in five-minute pitches followed by questions.",
                            List.of("Watch live pitches|Eight startups, five minutes each.",
                                    "Meet investors|Open discussion time with the jury.",
                                    "Find early customers|Try the products on the spot."),
                            "Demo Day attendance",
                            List.of("Why do you want to attend?|I am an investor|I am a founder|I am curious about startups",
                                    "Which sector interests you most?|Fintech|Health|Education",
                                    "Would you like to meet a founder after the pitches?|Yes, definitely|Maybe|No, just watching")),
                    new Timing(TimeState.UPCOMING, 2, 10, 0, 300, List.of(
                            new Session(0, 40, "Welcome and ecosystem update", "Speaker: Sami Jebali, Atlas Labs"),
                            new Session(45, 60, "Pitch session 1", "Four startups from the Atlas Labs programme"),
                            new Session(110, 60, "Pitch session 2", "Four startups from partner incubators"),
                            new Session(180, 45, "Investor panel", "Panel: three regional investors"),
                            new Session(230, 60, "Networking lunch", "Hosts: the Atlas Labs team"))),
                    new Crowd(50, 14, 8, 2, 0)),
            new EventSpec(new Staff(2, 1, List.of(0, 1)),
                    new Content("Atelier Cloud & DevOps", "Formation", "Centre de formation, Tunis Lac",
                            "A hands-on training day: containerise an application, build a delivery pipeline "
                                    + "and deploy it to the cloud. Bring your own laptop.",
                            List.of("Containerise an application|Write and run your first container images.",
                                    "Automate delivery|Build a continuous integration pipeline.",
                                    "Deploy to the cloud|Publish the application on a managed platform.",
                                    "Learn good practices|Monitoring, secrets and rollbacks."),
                            "Workshop enrolment",
                            List.of("What is your level with the command line?|Beginner|Comfortable|Advanced",
                                    "Do you have Docker installed?|Yes|No, I need help installing it|I am not sure",
                                    "Which cloud provider have you used before?|None|One of the large public clouds|A local hosting provider")),
                    new Timing(TimeState.UPCOMING, 5, 9, 0, 420, List.of(
                            new Session(0, 45, "Introduction to containers", "Trainer: Karim Dridi"),
                            new Session(60, 90, "Lab 1: building images", "Trainer: Anis Bouzid"),
                            new Session(165, 60, "Continuous integration basics", "Trainer: Ghada Tlili"),
                            new Session(240, 90, "Lab 2: pipeline to the cloud", "Trainers: Anis Bouzid and Ghada Tlili"),
                            new Session(345, 60, "Monitoring and wrap-up", "Trainer: Karim Dridi"))),
                    new Crowd(40, 12, 10, 1, 0)),
            new EventSpec(new Staff(1, 1, List.of(1, 2)),
                    new Content("Soirée networking Sfax", "Business", "Espace Les Oliviers, Sfax",
                            "An informal evening to meet local entrepreneurs, freelancers and students "
                                    + "from the Sfax business community.",
                            List.of("Meet local professionals|Structured and free networking rounds.",
                                    "Share your project|Two-minute lightning introductions.",
                                    "Find collaborators|Match skills with open projects."),
                            "Networking evening registration",
                            List.of("What is your profession?|Entrepreneur|Freelancer|Student",
                                    "What are you looking for?|Clients|Partners|Advice",
                                    "Would you like a short slot to introduce yourself?|Yes|No|Maybe")),
                    new Timing(TimeState.UPCOMING, 9, 18, 0, 180, List.of(
                            new Session(0, 30, "Welcome drinks", "Hosts: Club Sfax Entrepreneurs"),
                            new Session(30, 60, "Speed networking rounds", "Facilitator: Mariem Sellami"),
                            new Session(95, 45, "Lightning introductions", "Moderator: Bilel Hamdi"),
                            new Session(145, 30, "Open networking", "Hosts: Club Sfax Entrepreneurs"))),
                    new Crowd(70, 6, 12, 0, 0)),
            new EventSpec(new Staff(3, 0, List.of(0, 1)),
                    new Content("Salon de la musique andalouse", "Culture", "Théâtre municipal, Tunis",
                            "An evening of Andalusian music with a youth orchestra and guest soloists, "
                                    + "introduced by short talks on the history of the repertoire.",
                            List.of("Celebrate a heritage|A live programme of classical Andalusian pieces.",
                                    "Support young musicians|Proceeds fund music lessons for children.",
                                    "Learn the story|Short talks before each part of the concert."),
                            "Concert seat request",
                            List.of("How many seats do you need?|One|Two|Three or more",
                                    "Have you attended our concerts before?|This is my first time|Once or twice|Regularly",
                                    "Do you need an accessible seat?|No|Yes, step-free access|Yes, reserved front row")),
                    new Timing(TimeState.UPCOMING, 14, 18, 0, 240, List.of(
                            new Session(0, 30, "Doors and welcome", "Host: Fatma Khelifi, Association Jasmin Culture"),
                            new Session(30, 40, "Talk: the Andalusian repertoire", "Speaker: Prof. Mounir Gaaloul, musicologist"),
                            new Session(80, 60, "Concert part 1: the youth orchestra", "Youth orchestra of the association"),
                            new Session(150, 20, "Interval", "Refreshments in the foyer"),
                            new Session(175, 60, "Concert part 2: guest soloists", "Soloists: Ahlem Bouhlel and Sofiene Daoud"))),
                    new Crowd(120, 4, 15, 2, 0)),
            new EventSpec(new Staff(2, 0, List.of(1, 2)),
                    new Content("Conférence Cybersécurité", "Technologie", "Palais des congrès, Tunis",
                            "A conference on practical cybersecurity for small and medium companies: "
                                    + "threats, incident response and building a security culture.",
                            List.of("Understand current threats|Phishing, ransomware and supply-chain attacks.",
                                    "Prepare an incident response|Roles, tools and communication.",
                                    "Build a security culture|Training and policies that people follow."),
                            "Conference registration",
                            List.of("What is your role?|IT manager|Developer|Business owner",
                                    "How large is your company?|Fewer than 10 people|10 to 100 people|More than 100 people",
                                    "Which topic do you want covered the most?|Ransomware|Cloud security|Staff awareness")),
                    new Timing(TimeState.UPCOMING, 20, 9, 0, 480, List.of(
                            new Session(0, 40, "Opening keynote: the threat landscape", "Speaker: Leila Ben Romdhane, Carthage Digital Group"),
                            new Session(50, 60, "Phishing and social engineering", "Speaker: Wassim Hajji, security analyst"),
                            new Session(120, 60, "Ransomware: prevention and recovery", "Speaker: Imen Chtioui, incident responder"),
                            new Session(240, 60, "Securing cloud workloads", "Speaker: Karim Dridi"),
                            new Session(310, 70, "Workshop: tabletop incident exercise", "Facilitators: Anis Bouzid and Marwen Jlassi"),
                            new Session(390, 60, "Closing panel", "Panel of security leaders"))),
                    new Crowd(90, 0, 0, 0, 0)),
            // ---- PAST ----
            new EventSpec(new Staff(0, 0, List.of(0, 1)),
                    new Content("Masterclass Design Produit", "Design", "Atlas Labs, Tunis Lac",
                            "A masterclass on product design: from user research to a clickable prototype, "
                                    + "with practical critiques of the participants' work.",
                            List.of("Run user interviews|Plan and conduct short discovery interviews.",
                                    "Define the problem|Turn findings into a clear brief.",
                                    "Prototype quickly|Build a clickable prototype in a morning."),
                            "Masterclass registration",
                            List.of("What is your background?|Design|Development|Product or marketing",
                                    "Which design tool do you use?|Figma|Another design tool|Paper and whiteboard",
                                    "Which project will you bring?|A mobile app|A website|A physical product")),
                    new Timing(TimeState.PAST, -2, 10, 0, 360, List.of(
                            new Session(0, 45, "Why design matters for products", "Speaker: Rania Mekki"),
                            new Session(60, 75, "User research in practice", "Speaker: Sirine Ouni, UX researcher"),
                            new Session(150, 60, "Defining the problem", "Facilitator: Walid Ferchichi"),
                            new Session(240, 75, "Rapid prototyping lab", "Mentors: the Atlas Labs design team"),
                            new Session(320, 40, "Critique and closing", "Panel of three designers"))),
                    new Crowd(40, 0, 22, 2, 82)),
            new EventSpec(new Staff(3, 0, List.of(0, 1)),
                    new Content("Journée du bénévolat", "Autre", "Parc urbain, Monastir",
                            "A volunteering day with workshops, local associations' stands and a community "
                                    + "clean-up, to help newcomers find where they can contribute.",
                            List.of("Meet local associations|Fifteen stands presenting their work.",
                                    "Try a volunteer task|Short supervised activities for beginners.",
                                    "Sign up to contribute|Leave with a concrete next step."),
                            "Volunteer sign-up",
                            List.of("Which cause matters most to you?|Environment|Education|Health and solidarity",
                                    "How much time can you give?|A few hours a month|One day a week|Only during events",
                                    "Have you volunteered before?|Never|Occasionally|Regularly")),
                    new Timing(TimeState.PAST, -11, 9, 0, 360, List.of(
                            new Session(0, 40, "Welcome and presentation of the day", "Host: Fatma Khelifi"),
                            new Session(50, 80, "Associations' fair", "Fifteen local associations"),
                            new Session(140, 90, "Community clean-up", "Coordinator: Emna Rekik"),
                            new Session(240, 60, "Workshop: starting as a volunteer", "Trainer: Yosr Mansouri"),
                            new Session(310, 40, "Closing circle", "Hosts: Association Jasmin Culture"))),
                    new Crowd(60, 0, 17, 1, 70)),
            new EventSpec(new Staff(1, 0, List.of(0, 2)),
                    new Content("Tournoi e-sport inter-universités", "Sport", "Complexe sportif, Sfax",
                            "A friendly e-sport tournament between university teams, with commentary, "
                                    + "side matches for the audience and a final on the big screen.",
                            List.of("Bring universities together|Teams from six universities compete.",
                                    "Promote fair play|Clear rules and student referees.",
                                    "Offer a spectator experience|Live commentary and big-screen matches."),
                            "Tournament registration",
                            List.of("Will you play or watch?|I play in a team|I am a substitute|I watch",
                                    "Which university do you represent?|University of Sfax|University of Tunis|Another university",
                                    "Which game do you follow the most?|Football simulation|Racing|Strategy")),
                    new Timing(TimeState.PAST, -24, 10, 0, 420, List.of(
                            new Session(0, 40, "Opening and team check-in", "Host: Ahmed Louati"),
                            new Session(50, 120, "Group stage", "Referees: student volunteers"),
                            new Session(180, 60, "Audience side matches", "Commentator: Bilel Hamdi"),
                            new Session(250, 90, "Semi-finals", "Commentators: Ahmed Louati and Bilel Hamdi"),
                            new Session(350, 60, "Final and trophies", "Hichem Kammoun, Club Sfax Entrepreneurs"))),
                    new Crowd(80, 0, 26, 3, 75)),
            new EventSpec(new Staff(2, 0, List.of(0, 1, 2)),
                    new Content("Digital Transformation Day", "Business", "Centre d'affaires, Tunis Lac",
                            "A business day on digital transformation: case studies from Tunisian companies, "
                                    + "data-driven decisions and managing change in teams.",
                            List.of("Learn from real cases|Companies share their transformation journey.",
                                    "Use data to decide|Practical dashboards and indicators.",
                                    "Manage change|Bring teams along, not just tools.",
                                    "Connect with providers|Meet digital service companies."),
                            "Digital Transformation Day registration",
                            List.of("Which industry do you work in?|Services|Industry and manufacturing|Public sector",
                                    "What is your biggest digital challenge?|Choosing the right tools|Skills in the team|Budget",
                                    "Would you like a follow-up call from a speaker?|Yes|No|Later")),
                    new Timing(TimeState.PAST, -42, 9, 0, 480, List.of(
                            new Session(0, 40, "Opening keynote", "Speaker: Leila Ben Romdhane, Carthage Digital Group"),
                            new Session(50, 70, "Case study: a retailer goes digital", "Speaker: Lotfi Bargaoui, operations director"),
                            new Session(130, 60, "Data-driven decisions", "Speaker: Karim Dridi"),
                            new Session(240, 60, "Managing change in teams", "Speaker: Sonia Haddad"),
                            new Session(310, 80, "Round table: providers and clients", "Moderator: Anis Bouzid"),
                            new Session(400, 60, "Closing and networking", "Hosts: Carthage Digital Group"))),
                    new Crowd(100, 0, 28, 2, 68)));

    static List<EventSpec> all() {
        return ALL;
    }

    private DemoEvents() {
    }
}
