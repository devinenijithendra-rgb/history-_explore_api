
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- USER PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    role TEXT NOT NULL DEFAULT 'user'
        CHECK (role IN ('user', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CREATE PROFILE WHEN A USER REGISTERS
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email)
    VALUES (NEW.id, NEW.email)
    ON CONFLICT (id)
    DO UPDATE SET email = EXCLUDED.email;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE PROCEDURE public.handle_new_user();


-- HISTORICAL EVENTS
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL UNIQUE,
    years TEXT,
    region TEXT,
    period TEXT,
    summary TEXT NOT NULL,
    causes TEXT,
    timeline JSONB NOT NULL DEFAULT '[]'::JSONB,
    people JSONB NOT NULL DEFAULT '[]'::JSONB,
    impact TEXT,
    significance TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- BOOKMARKS
CREATE TABLE IF NOT EXISTS public.bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
    topic_title TEXT NOT NULL,
    topic_data JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, topic_title)
);


-- SEARCH HISTORY
CREATE TABLE IF NOT EXISTS public.search_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    query TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ENABLE SECURITY
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;


-- PROFILE SECURITY
DROP POLICY IF EXISTS "Profiles readable by owner"
ON public.profiles;

CREATE POLICY "Profiles readable by owner"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);


-- PUBLIC EVENT READING
DROP POLICY IF EXISTS "Events readable by everyone"
ON public.events;

CREATE POLICY "Events readable by everyone"
ON public.events
FOR SELECT
TO anon, authenticated
USING (true);


-- ADMIN EVENT MANAGEMENT
DROP POLICY IF EXISTS "Admins manage events"
ON public.events;

CREATE POLICY "Admins manage events"
ON public.events
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
        AND p.role = 'admin'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
        AND p.role = 'admin'
    )
);


-- USERS CAN MANAGE THEIR OWN BOOKMARKS
DROP POLICY IF EXISTS "Users manage own bookmarks"
ON public.bookmarks;

CREATE POLICY "Users manage own bookmarks"
ON public.bookmarks
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);


-- USERS CAN MANAGE THEIR OWN SEARCH HISTORY
DROP POLICY IF EXISTS "Users manage own searches"
ON public.search_history;

CREATE POLICY "Users manage own searches"
ON public.search_history
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);


-- SAMPLE HISTORY EVENTS
INSERT INTO public.events (
    title,
    years,
    region,
    period,
    summary,
    causes,
    timeline,
    people,
    impact,
    significance
)
VALUES

(
    'Indian Independence Movement',
    '1857–1947',
    'Asia',
    'Modern',
    'The Indian independence movement was a long struggle against British colonial rule. It included political organizing, mass protest and many forms of resistance. India became independent on 15 August 1947; Partition accompanied independence.',
    'British political and economic control, racial discrimination, taxation and demands for self-government strengthened resistance.',
    '[
        {"year":"1857","description":"The Indian Rebellion challenged East India Company rule."},
        {"year":"1885","description":"The Indian National Congress was founded."},
        {"year":"1930","description":"The Salt March became a major act of civil disobedience."},
        {"year":"1942","description":"The Quit India Movement called for an end to British rule."},
        {"year":"1947","description":"India became independent and Partition created India and Pakistan."}
    ]',
    '[
        "Mahatma Gandhi",
        "Jawaharlal Nehru",
        "Sardar Vallabhbhai Patel",
        "Subhas Chandra Bose",
        "Bhagat Singh"
    ]',
    'Independence ended British colonial rule. Partition caused mass migration and violence whose effects continue to shape the region.',
    'A major anti-colonial movement involving political organizing and many forms of resistance.'
),

(
    'French Revolution',
    '1789–1799',
    'Europe',
    'Early Modern',
    'The French Revolution transformed France, challenged absolute monarchy and the privileges of the nobility and clergy, and spread ideas about citizenship and popular sovereignty.',
    'Financial crisis, unequal taxation, food shortages, social inequality and Enlightenment ideas contributed to the revolution.',
    '[
        {"year":"1789","description":"The Estates-General met and the Bastille was stormed."},
        {"year":"1792","description":"The monarchy was abolished and France became a republic."},
        {"year":"1793–1794","description":"The Reign of Terror took place."},
        {"year":"1799","description":"Napoleon Bonaparte seized power."}
    ]',
    '[
        "Louis XVI",
        "Marie Antoinette",
        "Maximilien Robespierre",
        "Napoleon Bonaparte",
        "Olympe de Gouges"
    ]',
    'The revolution weakened feudal privileges and transformed French government, but also involved violence, war and instability.',
    'It influenced political movements and debates about equality and citizenship around the world.'
),

(
    'The Renaissance',
    'c. 14th–17th centuries',
    'Europe',
    'Early Modern',
    'The Renaissance was a cultural and intellectual movement that began in Italian city-states and spread across Europe, influencing art, literature, science and humanist scholarship.',
    'Urban wealth, trade, patronage, education and renewed interest in classical texts helped the movement develop.',
    '[
        {"year":"14th century","description":"Humanist scholarship and new artistic approaches grew in Italian cities."},
        {"year":"15th century","description":"Artistic innovation and patronage flourished."},
        {"year":"c. 1450","description":"Movable-type printing spread in Europe through Gutenberg’s press."},
        {"year":"16th century","description":"Renaissance ideas and styles spread widely across Europe."}
    ]',
    '[
        "Leonardo da Vinci",
        "Michelangelo",
        "Raphael",
        "Petrarch",
        "Johannes Gutenberg"
    ]',
    'The Renaissance influenced European art, education, literature, architecture and approaches to studying the natural world.',
    'It helped transform European cultural life and contributed to later intellectual movements.'
)

ON CONFLICT (title) DO NOTHING;
