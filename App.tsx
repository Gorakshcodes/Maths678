
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { Select } from './components/Select';
import { Button } from './components/Button';
import { Card } from './components/Card';
import { Loader } from './components/Loader';
import { Logo } from './components/Logo';
import { generateMathQuiz, generateSkillBatch } from './services/geminiService';
import { generateQuizPdf } from './services/pdfService';
import { GRADE_CURRICULUM, DIFFICULTY_LEVELS, QUESTION_TYPES, MATH_SYMBOLS, SKILL_LEVELS, SKILL_EXAMPLES, MASTERY_THRESHOLD } from './constants';
import type { QuestionData } from './types';

const GRADE_KEY = 'math678-grade';
const LESSON_KEY = 'math678-lesson';
const DIFFICULTY_KEY = 'math678-difficulty';
const QUESTION_TYPE_KEY = 'math678-question-type';
const UNLOCKED_LEVEL_KEY = 'math678-unlocked-level';

const safeLocalStorage = {
  getItem: (key: string): string | null => {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  },
  setItem: (key: string, value: string) => {
    try { localStorage.setItem(key, value); } catch (e) {}
  }
};

const STORAGE_SALT = "M678_S_";
const secureStore = (key: string, value: string) => {
    try {
        const encoded = btoa(STORAGE_SALT + value);
        safeLocalStorage.setItem(key, encoded);
    } catch (e) {
        safeLocalStorage.setItem(key, value);
    }
};

const secureRetrieve = (key: string, defaultValue: string): string => {
    try {
        const raw = safeLocalStorage.getItem(key);
        if (!raw) return defaultValue;
        const decoded = atob(raw);
        if (decoded.startsWith(STORAGE_SALT)) {
            return decoded.replace(STORAGE_SALT, "");
        }
        return defaultValue;
    } catch (e) {
        return defaultValue;
    }
};

const FOOTER_DISCLAIMER = "Disclaimer: Maths678 is an AI-powered independent educational tool to promote school kids to solve mathematics problems. We are not affiliated with any specific school boards. All content is for practice purposes only. Verify solutions with your teacher.";

const TERMS_CONTENT = [
    { title: "1. Educational Purpose & AI Technology", content: "Maths678 uses Google Gemini to generate practice problems. Verify all solutions with a teacher." },
    { title: "2. Curriculum Alignment", content: "Content is aligned with international standards for Grades 6, 7, and 8." }
];

const MathText = ({ text, className = "" }: { text: string, className?: string }) => {
    if (!text) return null;
    const parts = text.split(/(\^[\-0-9]+)/g);
    return (
        <span className={className}>
            {parts.map((part, index) => {
                if (part.startsWith('^')) {
                    const content = part.substring(1);
                    return <sup key={index} className="text-[0.6em] align-top relative top-[-0.2em]">{content}</sup>;
                }
                return <span key={index}>{part}</span>;
            })}
        </span>
    );
};

const SpaceBackground: React.FC = () => {
  const floatingElements = useMemo(() => {
    return Array.from({ length: 25 }).map((_, i) => {
      const left = Math.random() * 100;
      const duration = 15 + Math.random() * 20;
      const delay = Math.random() * 10;
      const fontSize = 14 + Math.random() * 24;
      const symbol = MATH_SYMBOLS[Math.floor(Math.random() * MATH_SYMBOLS.length)];
      return (
        <div key={i} className="floating-symbol" style={{ left: `${left}%`, fontSize: `${fontSize}px`, animation: `floatUp ${duration}s linear ${delay}s infinite` }}>
          {symbol}
        </div>
      );
    });
  }, []);
  return <div className="fixed inset-0 overflow-hidden pointer-events-none">{floatingElements}</div>;
};

const ThemeToggle = ({ isDark, toggle }: { isDark: boolean, toggle: () => void }) => (
  <div className="flex items-center gap-2 cursor-pointer" onClick={toggle}>
    <span className={`text-[12px] font-bold uppercase tracking-wider ${isDark ? 'text-[#9AA4B2]' : 'text-slate-400'}`}>Light</span>
    <div className={`w-10 h-5 flex items-center bg-gray-300 rounded-full p-1 duration-300 ease-in-out ${isDark ? 'bg-[#0A84FF]' : 'bg-slate-300'}`}>
      <div className={`bg-white w-3 h-3 rounded-full shadow-md transform duration-300 ease-in-out ${isDark ? 'translate-x-5' : ''}`}></div>
    </div>
    <span className={`text-[12px] font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-slate-400'}`}>Dark</span>
  </div>
);

const TermsModal = ({ isOpen, onClose, isDarkMode }: { isOpen: boolean, onClose: () => void, isDarkMode: boolean }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm p-4 animate-fade-in">
            <div className={`w-full max-w-2xl p-8 rounded-lg shadow-2xl relative ${isDarkMode ? 'bg-[#14171A] border border-[#272B30] text-white' : 'bg-white text-slate-800'}`}>
                <h2 className="text-2xl font-bold mb-4">Terms of Use</h2>
                <div className="space-y-4">
                    {TERMS_CONTENT.map((s, i) => (
                        <div key={i}><h3 className="font-bold">{s.title}</h3><p className="text-sm opacity-80">{s.content}</p></div>
                    ))}
                </div>
                <div className="mt-6 text-right"><Button onClick={onClose} isProMode={isDarkMode}>Close</Button></div>
            </div>
        </div>
    );
};

const App: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [grade, setGrade] = useState<number>(() => parseInt(safeLocalStorage.getItem(GRADE_KEY) || "6", 10));
  const [lesson, setLesson] = useState<string>(() => safeLocalStorage.getItem(LESSON_KEY) || "");
  const [difficulty, setDifficulty] = useState<string>(() => safeLocalStorage.getItem(DIFFICULTY_KEY) || DIFFICULTY_LEVELS[0]);
  const [questionType, setQuestionType] = useState<string>(() => safeLocalStorage.getItem(QUESTION_TYPE_KEY) || QUESTION_TYPES[1]);
  const [studyMaterial, setStudyMaterial] = useState("");
  
  const [generatedData, setGeneratedData] = useState<QuestionData[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  
  const [userAnswers, setUserAnswers] = useState<{[key: number]: string}>({});
  const [submitted, setSubmitted] = useState(false);

  const [appMode, setAppMode] = useState<'standard' | 'skill_builder'>('standard');
  const [skillLevel, setSkillLevel] = useState(1);
  const [maxUnlockedLevel, setMaxUnlockedLevel] = useState<number>(() => parseInt(secureRetrieve(UNLOCKED_LEVEL_KEY, "1"), 10));
  const [skillBatchData, setSkillBatchData] = useState<QuestionData[] | null>(null);
  const [currentSkillIndex, setCurrentSkillIndex] = useState(0);
  const [userSkillAnswers, setUserSkillAnswers] = useState<string[]>([]);
  const [skillBatchCompleted, setSkillBatchCompleted] = useState(false);
  const [skillScore, setSkillScore] = useState(0);
  const [weakAreas, setWeakAreas] = useState<string[]>([]);

  useEffect(() => {
    safeLocalStorage.setItem(GRADE_KEY, grade.toString());
    safeLocalStorage.setItem(LESSON_KEY, lesson);
    safeLocalStorage.setItem(DIFFICULTY_KEY, difficulty);
    safeLocalStorage.setItem(QUESTION_TYPE_KEY, questionType);
    secureStore(UNLOCKED_LEVEL_KEY, maxUnlockedLevel.toString());
  }, [grade, lesson, difficulty, questionType, maxUnlockedLevel]);

  const availableLessons = useMemo(() => GRADE_CURRICULUM[grade] || [], [grade]);

  // Smoother navigation handler
  const resetToSetup = () => {
    setGeneratedData(null);
    setSkillBatchData(null);
    setSkillBatchCompleted(false);
    setSubmitted(false);
    setUserAnswers({});
    setUserSkillAnswers([]);
    setCurrentSkillIndex(0);
  };

  const handleGenerateQuiz = async () => {
    setLoading(true);
    setGeneratedData(null);
    setSubmitted(false);
    setUserAnswers({});
    try {
      const data = await generateMathQuiz(grade, lesson, difficulty, questionType);
      setGeneratedData(data);
    } catch (error) {
      alert("Error generating quiz.");
    } finally {
      setLoading(false);
    }
  };

  const handleStartSkillBuilder = async (retry: boolean = false) => {
    setLoading(true);
    setSkillBatchData(null);
    setSkillBatchCompleted(false);
    setUserSkillAnswers([]);
    setCurrentSkillIndex(0);
    try {
      const data = await generateSkillBatch(grade, lesson, skillLevel, retry ? weakAreas : []);
      setSkillBatchData(data);
    } catch (error) {
      alert("Error generating skill batch.");
    } finally {
      setLoading(false);
    }
  };

  const calculateScore = () => {
    if (!generatedData) return 0;
    return generatedData.filter((item, idx) => {
      const userAns = (userAnswers[idx] || "").trim().toLowerCase();
      const correctAns = item.answer.trim().toLowerCase();
      return userAns.charAt(0) === correctAns.charAt(0);
    }).length;
  };

  const finishSkillBatch = () => {
    if (!skillBatchData) return;
    let correctCount = 0;
    const newWeakAreas: string[] = [];
    skillBatchData.forEach((q, idx) => {
      const userAns = (userSkillAnswers[idx] || "").charAt(0).toLowerCase();
      const correctAns = q.answer.charAt(0).toLowerCase();
      if (userAns === correctAns) {
        correctCount++;
      } else {
        newWeakAreas.push(`Problem: ${q.question} \nAnswer: ${q.answer}`);
      }
    });
    setSkillScore(correctCount);
    setWeakAreas(newWeakAreas);
    if (correctCount >= MASTERY_THRESHOLD && skillLevel === maxUnlockedLevel && skillLevel < 5) {
      setMaxUnlockedLevel(prev => prev + 1);
    }
    setSkillBatchCompleted(true);
  };

  // View Controller logic
  const isHomeView = !started;
  const isSetupView = started && !generatedData && !skillBatchData && !skillBatchCompleted;

  if (isHomeView) {
    return (
      <div className="cosmic-bg flex flex-col items-center justify-center min-h-screen">
        <SpaceBackground />
        <div className="animate-scale-in flex flex-col items-center">
            <Logo className="mb-8 scale-150" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto w-full z-10 px-4 mt-8">
            {[6, 7, 8].map(g => (
                <button key={g} onClick={() => { setGrade(g); setStarted(true); }} className="p-8 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 hover:bg-white/20 transition-all text-6xl font-black text-white hover:scale-105 duration-300">
                {g}
                </button>
            ))}
            </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 ${isDarkMode ? 'dark-mode-bg' : 'quiz-mode-bg'}`}>
      <div className="flex-grow max-w-4xl mx-auto px-4 py-8 w-full">
        {/* Navigation Bar */}
        <div className="flex justify-between items-center mb-6 animate-fade-in">
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setStarted(false)} isProMode={isDarkMode} className="!py-1.5 !px-3 text-xs">← Home</Button>
            {(generatedData || skillBatchData || skillBatchCompleted) && (
              <Button variant="secondary" onClick={resetToSetup} isProMode={isDarkMode} className="!py-1.5 !px-3 text-xs">⟲ Setup</Button>
            )}
          </div>
          <ThemeToggle isDark={isDarkMode} toggle={() => setIsDarkMode(!isDarkMode)} />
        </div>

        <Header isDarkMode={isDarkMode} />

        {/* Setup Phase */}
        {isSetupView && (
          <div className="animate-fade-in">
            <Card className={isDarkMode ? 'bg-[#14171A] border-[#272B30]' : 'shadow-lg'}>
                <div className="flex border-b border-gray-200 dark:border-[#272B30] mb-8">
                    <button onClick={() => setAppMode('standard')} className={`flex-1 pb-4 font-bold text-lg transition-all ${appMode === 'standard' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-gray-400'}`}>Standard Practice</button>
                    <button onClick={() => setAppMode('skill_builder')} className={`flex-1 pb-4 font-bold text-lg transition-all ${appMode === 'skill_builder' ? 'border-b-4 border-indigo-600 text-indigo-600' : 'text-gray-400'}`}>Build Skill</button>
                </div>
                
                <div className="space-y-6">
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Select label="Unit / Topic" options={availableLessons} value={lesson} onChange={e => setLesson(e.target.value)} isDarkMode={isDarkMode} />
                    <Select label="Difficulty" options={DIFFICULTY_LEVELS} value={difficulty} onChange={e => setDifficulty(e.target.value)} isDarkMode={isDarkMode} />
                    {appMode === 'standard' && (
                        <Select label="Question Type" options={QUESTION_TYPES} value={questionType} onChange={e => setQuestionType(e.target.value)} isDarkMode={isDarkMode} />
                    )}
                </div>

                {appMode === 'standard' ? (
                    <div className="animate-fade-in pt-4 flex justify-end">
                        <Button onClick={handleGenerateQuiz} isProMode={isDarkMode} className="w-full md:w-auto px-10 h-[50px]">Generate Quiz</Button>
                    </div>
                ) : (
                    <div className="space-y-4 animate-fade-in">
                        <h3 className={`font-bold mb-2 ${isDarkMode ? 'text-gray-400' : 'text-slate-600'}`}>Target Level:</h3>
                        <div className="grid grid-cols-1 gap-3">
                            {[1, 2, 3, 4, 5].map(lvl => {
                                const isLocked = lvl > maxUnlockedLevel;
                                return (
                                    <button 
                                        key={lvl} 
                                        onClick={() => !isLocked && setSkillLevel(lvl)} 
                                        disabled={isLocked}
                                        className={`p-4 border-2 rounded-xl text-left transition-all relative overflow-hidden group ${
                                            skillLevel === lvl 
                                            ? (isDarkMode ? 'border-[#0A84FF] bg-[#1A1D21] text-white shadow-[0_0_15px_rgba(10,132,255,0.2)]' : 'border-indigo-600 bg-indigo-50 text-indigo-900') 
                                            : isLocked
                                                ? (isDarkMode ? 'border-[#272B30] text-gray-700 bg-transparent' : 'border-slate-100 bg-slate-50 text-slate-300 opacity-60')
                                                : (isDarkMode ? 'border-[#272B30] text-[#9AA4B2] hover:border-[#3A3F45]' : 'border-slate-200 text-slate-500 hover:border-slate-300')
                                        }`}
                                    >
                                        <div className="flex justify-between items-center">
                                            <div className="flex flex-col">
                                                <span className="text-xs uppercase font-black opacity-50 mb-0.5">Level {lvl}</span>
                                                <span className="font-bold">{SKILL_LEVELS[lvl as keyof typeof SKILL_LEVELS].split('(')[0]}</span>
                                            </div>
                                            {isLocked && <span className="text-xl">🔒</span>}
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                        <div className="flex justify-end pt-4"><Button onClick={() => handleStartSkillBuilder(false)} isProMode={isDarkMode} className="w-full md:w-auto px-10">Start Skill Builder</Button></div>
                    </div>
                )}
                </div>
            </Card>
          </div>
        )}

        {loading && <Loader isProMode={isDarkMode} />}

        {/* Quiz Phase: Skill Builder */}
        {skillBatchData && !skillBatchCompleted && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center px-2">
                <div className="flex flex-col">
                    <span className={`text-xs uppercase font-black tracking-widest ${isDarkMode ? 'text-blue-400' : 'text-indigo-500'}`}>Level {skillLevel} Mastery</span>
                    <span className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{lesson}</span>
                </div>
                <div className="text-right">
                    <span className="font-mono text-2xl font-bold">{currentSkillIndex + 1}</span>
                    <span className="opacity-40 font-mono text-sm"> / 10</span>
                </div>
            </div>
            
            <Card className={`${isDarkMode ? 'bg-[#14171A] border-[#272B30]' : 'shadow-lg border-t-4 border-indigo-500'}`}>
              <div className="p-4 bg-indigo-50 dark:bg-[#111315] rounded-xl mb-8 border border-indigo-100 dark:border-[#272B30]">
                <p className="text-xl md:text-2xl font-medium leading-relaxed"><MathText text={skillBatchData[currentSkillIndex].question} /></p>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                {skillBatchData[currentSkillIndex].options?.map((opt, i) => {
                    const isSelected = userSkillAnswers[currentSkillIndex] === opt;
                    return (
                        <button 
                            key={i} 
                            onClick={() => { const a = [...userSkillAnswers]; a[currentSkillIndex] = opt; setUserSkillAnswers(a); }} 
                            className={`w-full p-5 border-2 rounded-xl text-left transition-all text-lg ${
                                isSelected 
                                ? (isDarkMode ? 'bg-[#0A84FF] text-white border-[#0A84FF] shadow-lg' : 'bg-indigo-600 text-white border-indigo-600 shadow-md') 
                                : (isDarkMode ? 'border-[#272B30] text-[#9AA4B2] hover:border-[#3A3F45] bg-[#111315]' : 'border-slate-200 text-slate-700 hover:bg-slate-50')
                            }`}
                        >
                            <MathText text={opt} />
                        </button>
                    );
                })}
              </div>
              <div className="mt-10 flex justify-end">
                <Button 
                    onClick={() => currentSkillIndex === 9 ? finishSkillBatch() : setCurrentSkillIndex(prev => prev + 1)} 
                    disabled={!userSkillAnswers[currentSkillIndex]} 
                    isProMode={isDarkMode}
                    className="px-12"
                >
                  {currentSkillIndex === 9 ? 'Complete Mastery Check' : 'Next Question →'}
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Results Phase: Skill Builder */}
        {skillBatchCompleted && (
          <div className="space-y-8 animate-fade-in pb-20">
            <Card className="text-center shadow-2xl overflow-hidden relative border-t-8 border-indigo-500">
              <div className="absolute top-0 right-0 p-4">
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${isDarkMode ? 'bg-blue-900/40 text-blue-400' : 'bg-indigo-100 text-indigo-600'}`}>Lvl {skillLevel} Results</span>
              </div>
              <h2 className="text-3xl font-black mb-2 pt-4">Learning Report</h2>
              <p className="opacity-60 mb-8">{lesson}</p>
              
              <div className="flex justify-center items-baseline mb-8">
                <div className={`text-7xl font-black ${skillScore >= MASTERY_THRESHOLD ? 'text-green-500' : 'text-amber-500'}`}>
                    {skillScore}
                </div>
                <div className="text-2xl font-bold opacity-30 ml-2">/ 10</div>
              </div>

              <div className="flex flex-wrap justify-center gap-4 border-t pt-8 border-gray-100 dark:border-gray-800">
                {skillScore >= MASTERY_THRESHOLD && skillLevel < 5 && (
                    <Button onClick={() => { setSkillLevel(prev => prev + 1); handleStartSkillBuilder(false); }} isProMode={isDarkMode} className="shadow-lg">Next Level: {skillLevel + 1} →</Button>
                )}
                <Button variant="secondary" onClick={() => handleStartSkillBuilder(true)} isProMode={isDarkMode}>Adaptive Practice</Button>
                <Button variant="secondary" onClick={() => generateQuizPdf(skillBatchData || [], lesson, `Skill Level ${skillLevel}`, 'MCQ')} isProMode={isDarkMode}>Save as PDF</Button>
                <Button variant="secondary" onClick={resetToSetup} isProMode={isDarkMode}>New Unit</Button>
              </div>
            </Card>
            
            <div className="flex items-center gap-4 my-8">
                <div className="h-px flex-grow bg-gray-300 dark:bg-gray-800"></div>
                <h3 className="text-sm font-black uppercase tracking-[0.2em] opacity-50">Detailed Breakdown</h3>
                <div className="h-px flex-grow bg-gray-300 dark:bg-gray-800"></div>
            </div>

            <div className="space-y-6">
                {skillBatchData?.map((item, idx) => {
                const userAns = userSkillAnswers[idx] || "";
                const correctLetter = item.answer.charAt(0);
                const isCorrect = userAns.startsWith(correctLetter);
                const correctFull = item.options?.find(o => o.startsWith(correctLetter)) || item.answer;

                return (
                    <Card key={idx} className={`${isDarkMode ? 'bg-[#14171A] border-[#272B30]' : 'shadow-sm'} border-l-4 ${isCorrect ? 'border-l-green-500' : 'border-l-red-500'} animate-fade-in`}>
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-xs font-black opacity-30">Problem {idx + 1}</span>
                            <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded ${isCorrect ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                {isCorrect ? 'Correct' : 'Misconception Found'}
                            </span>
                        </div>
                        <p className="mb-6 text-lg leading-relaxed"><MathText text={item.question} /></p>
                        
                        <div className="grid md:grid-cols-2 gap-4 mb-6">
                            <div className={`p-4 rounded-xl ${isCorrect ? 'bg-green-50 dark:bg-green-900/10' : 'bg-red-50 dark:bg-red-900/10'}`}>
                                <p className="text-[10px] font-black uppercase opacity-50 mb-1">Your response</p>
                                <p className={`font-bold ${isCorrect ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}><MathText text={userAns} /></p>
                            </div>
                            <div className={`p-4 rounded-xl ${isDarkMode ? 'bg-[#111315]' : 'bg-blue-50'}`}>
                                <p className="text-[10px] font-black uppercase opacity-50 mb-1">Correct answer</p>
                                <p className="font-bold text-indigo-600"><MathText text={correctFull} /></p>
                            </div>
                        </div>

                        <div className={`p-5 rounded-xl text-sm ${isDarkMode ? 'bg-[#1A1D21] border border-[#272B30]' : 'bg-slate-50 border border-slate-100'}`}>
                            <strong className="block mb-2 text-[10px] font-black uppercase opacity-50 tracking-widest">Logic & Steps</strong>
                            <div className="space-y-3 opacity-90 leading-relaxed">
                            {item.solution.split('\n').map((step, i) => <p key={i}><MathText text={step} /></p>)}
                            </div>
                        </div>
                    </Card>
                );
                })}
            </div>
          </div>
        )}

        {/* Quiz Phase: Standard */}
        {generatedData && (
          <div className="space-y-6 animate-fade-in pb-20">
            {submitted && (
                <Card className="text-center shadow-xl border-b-4 border-indigo-500 overflow-hidden relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/50 to-transparent dark:from-indigo-900/10 pointer-events-none"></div>
                    <h2 className="text-3xl font-black mb-2">Practice Complete</h2>
                    <div className="text-6xl font-black text-indigo-600 dark:text-[#0A84FF] my-6">
                        {calculateScore()} <span className="text-2xl font-bold opacity-30 -ml-2">/ {generatedData.length}</span>
                    </div>
                    <div className="flex justify-center gap-4 mt-8 relative z-10">
                        <Button onClick={handleGenerateQuiz} isProMode={isDarkMode}>Generate New Set</Button>
                        <Button variant="secondary" onClick={() => generateQuizPdf(generatedData, lesson, difficulty, questionType)} isProMode={isDarkMode}>Download Result PDF</Button>
                    </div>
                </Card>
            )}
            
            <div className="flex items-center gap-4 my-8">
                <div className="h-px flex-grow bg-gray-300 dark:bg-gray-800"></div>
                <h3 className="text-sm font-black uppercase tracking-[0.2em] opacity-50">Quiz Content</h3>
                <div className="h-px flex-grow bg-gray-300 dark:bg-gray-800"></div>
            </div>

            {generatedData.map((item, idx) => {
              const userVal = userAnswers[idx] || "";
              const correctLtr = item.answer.charAt(0);
              const isCorrect = userVal.startsWith(correctLtr);

              return (
                <Card key={idx} className={`${isDarkMode ? 'bg-[#14171A] border-[#272B30]' : 'shadow-sm'} ${submitted ? (isCorrect ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500') : ''} animate-fade-in`}>
                  <div className="flex justify-between items-start mb-4">
                      <span className="text-xs font-black opacity-30 uppercase tracking-widest">Problem {idx + 1}</span>
                      {submitted && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${isCorrect ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                              {isCorrect ? 'Correct' : 'Error'}
                          </span>
                      )}
                  </div>
                  <p className="text-xl font-medium mb-8 leading-relaxed"><MathText text={item.question} /></p>
                  
                  {item.options ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {item.options.map(opt => (
                        <button 
                            key={opt} 
                            onClick={() => !submitted && setUserAnswers({...userAnswers, [idx]: opt})} 
                            className={`p-4 border-2 rounded-xl text-left transition-all ${
                                userAnswers[idx] === opt 
                                ? (isDarkMode ? 'bg-[#0A84FF] text-white border-[#0A84FF]' : 'bg-indigo-600 text-white border-indigo-600') 
                                : (isDarkMode ? 'border-[#272B30] text-[#9AA4B2] hover:border-[#3A3F45]' : 'border-slate-200 text-slate-700 hover:bg-slate-50')
                            } ${submitted ? 'cursor-default' : ''}`}
                        >
                          <MathText text={opt} />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <textarea 
                        className={`w-full p-4 border-2 rounded-xl focus:ring-4 transition-all ${isDarkMode ? 'bg-[#111315] border-[#272B30] focus:ring-blue-900/30' : 'bg-white border-slate-200 focus:ring-indigo-100'}`} 
                        rows={2} 
                        placeholder="Type your numerical or text answer..." 
                        value={userAnswers[idx] || ""} 
                        onChange={e => setUserAnswers({...userAnswers, [idx]: e.target.value})} 
                        disabled={submitted} 
                    />
                  )}

                  {submitted && (
                    <div className={`mt-8 p-6 rounded-xl text-sm ${isDarkMode ? 'bg-[#1A1D21] border border-[#272B30]' : 'bg-indigo-50/50 border border-indigo-100'}`}>
                      <div className="flex items-center gap-2 mb-4">
                          <span className="text-indigo-600 font-black text-[10px] uppercase tracking-widest">Correct Solution</span>
                          <div className="h-px flex-grow bg-indigo-200/50"></div>
                      </div>
                      <p className="font-bold text-indigo-600 text-lg mb-3">Answer: {item.answer}</p>
                      <div className="space-y-2 opacity-80 leading-relaxed">
                        {item.solution.split('\n').map((line, i) => <p key={i}><MathText text={line} /></p>)}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}

            {!submitted && (
                <div className="flex flex-col sm:flex-row justify-center gap-4 pt-12">
                    <Button onClick={() => setSubmitted(true)} isProMode={isDarkMode} className="px-16 shadow-lg h-[60px] text-lg">Check All Answers</Button>
                    <Button variant="secondary" onClick={() => generateQuizPdf(generatedData, lesson, difficulty, questionType)} isProMode={isDarkMode} className="h-[60px]">Download PDF</Button>
                </div>
            )}
          </div>
        )}
      </div>

      <footer className="py-12 text-center text-[10px] opacity-40 px-6 mt-auto">
        <p className="max-w-xl mx-auto leading-relaxed uppercase tracking-widest">{FOOTER_DISCLAIMER}</p>
        <div className="mt-4 flex justify-center gap-6">
          <button onClick={() => setShowTerms(true)} className="underline font-bold hover:opacity-100 transition-opacity">Terms of Use</button>
          <span className="opacity-30">|</span>
          <span className="font-bold">Maths678 v2.5.0</span>
        </div>
      </footer>
      <TermsModal isOpen={showTerms} onClose={() => setShowTerms(false)} isDarkMode={isDarkMode} />
    </div>
  );
};

export default App;
