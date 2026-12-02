
import React, { useState, useCallback, useRef } from 'react';
import { Fretboard } from './components/Fretboard';
import { ScaleFretboard } from './components/ScaleFretboard';
import { ChordSnapshot } from './components/ChordSnapshot';
import { TabEditor } from './components/TabEditor';
import { TabSnapshot } from './components/TabSnapshot';
import { NoteData, SavedChord, ChordStyle, GraphicObject, TabScore } from './types';
import { createEmptyScore, cloneScore, tabHeight } from './utils/tabs';
import { getNoteAtPosition, detectChordName, getEnharmonicSuggestion, TUNINGS, playNotes, SCALE_TYPES, getScaleNotes, getScaleNoteName, NOTES, getNoteDisplay } from './utils/theory';
import { Trash2, Camera, X, Play, Settings2, MousePointer2, Type, Guitar, FileText, Printer, ToggleRight, ToggleLeft, Layers, Circle, Square, Triangle, MousePointerClick, Shapes, Move, RotateCw, Bold, HelpCircle, Info, BookOpen, Layout, AlignLeft, AlignCenter, AlignRight, AlignJustify, Music } from 'lucide-react';
import { toPng } from 'html-to-image';

// --- MANUAL COMPONENT ---
const ManualModal = ({ onClose }: { onClose: () => void }) => (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
        <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200 flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-2xl sticky top-0 z-10">
                <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3"><BookOpen className="text-indigo-600" /> Manual de Usuario <span className="text-sm font-normal text-slate-500 bg-slate-200 px-2 py-1 rounded-full">v.2.0</span></h2>
                <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={24} className="text-slate-500" /></button>
            </div>

            <div className="p-8 space-y-10 text-slate-600 leading-relaxed overflow-y-auto">

                {/* SECCIÓN 1: EDITOR */}
                <section>
                    <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2 border-b border-slate-200 pb-2"><Guitar className="text-indigo-500" /> 1. Modo Editor</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <h4 className="font-bold text-slate-800 mb-2">Interacción con el Diapasón</h4>
                            <ul className="space-y-2 list-disc pl-5 text-sm">
                                <li><strong>Click:</strong> Agrega o quita notas.</li>
                                <li><strong>Click derecho (o botón Enarmonía):</strong> Cambia la alteración (Sostenido <span className="font-mono">#</span> ↔ Bemol <span className="font-mono">b</span>).</li>
                                <li><strong>Arrastrar:</strong> Desplaza la vista del diapasón si es necesario.</li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-bold text-slate-800 mb-2">Herramientas Principales</h4>
                            <ul className="space-y-2 list-disc pl-5 text-sm">
                                <li><strong>Definir Fundamental:</strong> Activa esta herramienta y toca una nota para marcarla en <span className="text-red-500 font-bold">rojo</span> como tónica.</li>
                                <li><strong>Estilo:</strong> Personaliza colores, inlays y números de trastes.</li>
                                <li><strong>Capturar:</strong> Envía el diagrama actual al documento (Máx. 9).</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* SECCIÓN 2: DOCUMENTO */}
                <section>
                    <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2 border-b border-slate-200 pb-2"><FileText className="text-indigo-500" /> 2. Modo Documento (Hoja de Trabajo)</h3>
                    <p className="mb-4 text-sm">Aquí es donde maquetas tu hoja final. Puedes organizar tus acordes capturados y enriquecer el documento con gráficos y texto.</p>

                    <div className="space-y-6">
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                            <h4 className="font-bold text-indigo-700 mb-2 flex items-center gap-2"><Move size={18} /> Gestión de Acordes</h4>
                            <ul className="space-y-2 list-disc pl-5 text-sm">
                                <li><strong>Reordenar:</strong> Haz click y arrastra cualquier diagrama de acorde para cambiarlo de posición en la cuadrícula.</li>
                                <li><strong>Editar Título:</strong> Haz click sobre el nombre del acorde para renombrarlo manualmente.</li>
                                <li><strong>Eliminar:</strong> Usa el icono de papelera sobre un acorde para quitarlo de la hoja.</li>
                            </ul>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                            <h4 className="font-bold text-indigo-700 mb-2 flex items-center gap-2"><Shapes size={18} /> Gráficos y Texto</h4>
                            <p className="text-sm mb-3">Usa el panel inferior "Inspector" para agregar elementos:</p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs font-mono text-slate-500 mb-4">
                                <span className="bg-white px-2 py-1 rounded border text-center">Texto</span>
                                <span className="bg-white px-2 py-1 rounded border text-center">Cuadrado</span>
                                <span className="bg-white px-2 py-1 rounded border text-center">Círculo</span>
                                <span className="bg-white px-2 py-1 rounded border text-center">Flecha</span>
                            </div>
                            <ul className="space-y-2 list-disc pl-5 text-sm">
                                <li><strong>Mover:</strong> Arrastra cualquier elemento gráfico libremente por la hoja.</li>
                                <li><strong>Redimensionar:</strong> Usa los pequeños cuadros blancos en las esquinas de un elemento seleccionado para cambiar su tamaño.</li>
                                <li><strong>Editar Propiedades:</strong> Al seleccionar un elemento, el panel inferior mostrará opciones específicas:
                                    <ul className="pl-4 mt-1 list-[circle] text-slate-500">
                                        <li><strong>Color y Opacidad:</strong> Cambia el relleno y la transparencia.</li>
                                        <li><strong>Capas:</strong> Usa los botones de "Capas" para traer elementos al frente o enviarlos al fondo.</li>
                                        <li><strong>Texto:</strong> Cambia la fuente (Serif, Sans, Mono, Opus), tamaño y negrita.</li>
                                    </ul>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* SECCIÓN 3: EXPORTACIÓN */}
                <section>
                    <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2 border-b border-slate-200 pb-2"><Printer className="text-indigo-500" /> 3. Exportación</h3>
                    <p className="text-sm">Una vez terminada tu hoja, haz click en <strong>"Exportar A4"</strong>. Se generará una imagen de alta calidad (PNG) lista para imprimir o compartir digitalmente.</p>
                </section>

                <div className="mt-8 p-4 bg-indigo-50 border border-indigo-100 rounded-xl text-sm text-indigo-800 flex items-start gap-3">
                    <Info className="shrink-0 mt-0.5" size={18} />
                    <p><strong>Nota:</strong> Para brindar tus recomendaciones y sugerencias tras tu experiencia de usuario, podés escribirnos al correo: <a href="mailto:adolfodeboeck@gmail.com" className="underline font-bold hover:text-indigo-900">adolfodeboeck@gmail.com</a>.</p>
                </div>

            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-end sticky bottom-0 z-10">
                <button onClick={onClose} className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-colors shadow-lg">¡Entendido, a crear!</button>
            </div>
        </div>
    </div>
);

const App: React.FC = () => {
    const [chordTuningId, setChordTuningId] = useState<string>('standard');
    const tuning = TUNINGS[chordTuningId] || TUNINGS['standard'];
    const [showManual, setShowManual] = useState<boolean>(false);
    const [selectedNotes, setSelectedNotes] = useState<NoteData[]>([]);
    const [rootNote, setRootNote] = useState<NoteData | null>(null);
    const [setRootMode, setSetRootMode] = useState<boolean>(false);
    const [enharmonicMode, setEnharmonicMode] = useState<boolean>(false);
    const [noteDisplayMode, setNoteDisplayMode] = useState<'intervals' | 'notes'>('intervals');
    const [useFlats, setUseFlats] = useState<boolean>(false);
    const [fretCount, setFretCount] = useState<number>(16);
    const [showFretNumbers, setShowFretNumbers] = useState<boolean>(true);
    const [showInlays, setShowInlays] = useState<boolean>(true);
    const [accentColor, setAccentColor] = useState<'slate' | 'blue' | 'gold' | 'pink'>('slate');
    const [savedChords, setSavedChords] = useState<SavedChord[]>([]);
    const [docTitle, setDocTitle] = useState("Hoja de Diagramas");
    const [docSubtitle, setDocSubtitle] = useState(new Date().toLocaleDateString());
    const [generalMode, setGeneralMode] = useState(false);
    const [docToolMode, setDocToolMode] = useState<'general' | 'particular' | 'graphics'>('general');
    const [selectedChordId, setSelectedChordId] = useState<string | null>(null);
    const [selectedGraphicId, setSelectedGraphicId] = useState<string | null>(null);
    const [globalStyle, setGlobalStyle] = useState<ChordStyle>({ noteShape: 'circle', noteColor: 'default', rootColor: '#000000', noteSize: 1, fontFamily: 'Sans', fontSize: 1 });
    const [graphics, setGraphics] = useState<GraphicObject[]>([]);
    const [activeTab, setActiveTab] = useState<'editor' | 'appearance'>('editor');
    const [viewMode, setViewMode] = useState<'editor' | 'document' | 'scales' | 'tabs'>('editor');
    const [tabScore, setTabScore] = useState<TabScore>(() => createEmptyScore());
    const [dismissedSuggestion, setDismissedSuggestion] = useState<string>("");
    const [draggedChordIndex, setDraggedChordIndex] = useState<number | null>(null);
    const fretboardContainerRef = useRef<HTMLDivElement>(null);
    const documentRef = useRef<HTMLDivElement>(null);

    // ... Handlers ...
    const [selectedScaleRoot, setSelectedScaleRoot] = useState<NoteData | null>(null);
    const [selectedScaleType, setSelectedScaleType] = useState<string>('major');
    const [scaleStartFret, setScaleStartFret] = useState<number>(0);
    const [scaleEndFret, setScaleEndFret] = useState<number>(12);
    const [scaleUseFlats, setScaleUseFlats] = useState<boolean>(false);

    const toggleScaleFlats = () => {
        const next = !scaleUseFlats;
        setScaleUseFlats(next);
        if (selectedScaleRoot) {
            setSelectedScaleRoot(prev => prev ? { ...prev, accidental: next ? 'b' : '#' } : null);
        }
    };

    const handleToggleNote = useCallback((stringIndex: number, fret: number) => {
        const noteInfo = getNoteAtPosition(stringIndex, fret, chordTuningId);
        const newNote: NoteData = { stringIndex, fretNumber: fret, note: noteInfo.note, absoluteSemitone: noteInfo.absolute, octave: noteInfo.octave, isRoot: false, accidental: useFlats ? 'b' : '#' };
        if (setRootMode) {
            const exists = selectedNotes.find(n => n.stringIndex === stringIndex && n.fretNumber === fret);
            if (exists) setRootNote(exists);
            else { const others = selectedNotes.filter(n => n.stringIndex !== stringIndex); setSelectedNotes([...others, newNote]); setRootNote(newNote); }
            setSetRootMode(false); return;
        }
        const exists = selectedNotes.find(n => n.stringIndex === stringIndex && n.fretNumber === fret);
        if (exists) {
            const remaining = selectedNotes.filter(n => n !== exists); setSelectedNotes(remaining);
            if (rootNote && exists.stringIndex === rootNote.stringIndex && exists.fretNumber === rootNote.fretNumber) {
                const nextLowest = remaining.length ? [...remaining].sort((a, b) => a.absoluteSemitone - b.absoluteSemitone)[0] : null;
                setRootNote(nextLowest);
            }
        } else {
            const others = selectedNotes.filter(n => n.stringIndex !== stringIndex); const nextNotes = [...others, newNote]; setSelectedNotes(nextNotes);
            if (nextNotes.length === 1 && !rootNote) setRootNote(newNote);
        }
    }, [selectedNotes, rootNote, setSetRootMode, useFlats, chordTuningId]);

    const handleNoteClick = (note: NoteData) => {
        if (setRootMode) { setRootNote(note); setSetRootMode(false); return; }
        const nextAccidental: 'b' | '#' = note.accidental === 'b' ? '#' : 'b';
        const isSame = (n: NoteData) => n.stringIndex === note.stringIndex && n.fretNumber === note.fretNumber;
        setSelectedNotes(prev => prev.map(n => isSame(n) ? { ...n, accidental: nextAccidental } : n));
        setRootNote(prev => (prev && isSame(prev)) ? { ...prev, accidental: nextAccidental } : prev);
        if (enharmonicMode) setEnharmonicMode(false);
    };

    const toggleGlobalFlats = () => {
        const next = !useFlats;
        const acc: 'b' | '#' = next ? 'b' : '#';
        setUseFlats(next);
        setSelectedNotes(prev => prev.map(n => ({ ...n, accidental: acc })));
        setRootNote(prev => prev ? { ...prev, accidental: acc } : null);
    };

    const changeChordTuning = (newTuningId: string) => {
        setChordTuningId(newTuningId);
        setSelectedNotes(prev => prev.map(n => {
            const info = getNoteAtPosition(n.stringIndex, n.fretNumber, newTuningId);
            return { ...n, note: info.note, absoluteSemitone: info.absolute, octave: info.octave };
        }));
        setRootNote(prev => {
            if (!prev) return null;
            const info = getNoteAtPosition(prev.stringIndex, prev.fretNumber, newTuningId);
            return { ...prev, note: info.note, absoluteSemitone: info.absolute, octave: info.octave };
        });
    };

    const effectiveRoot = rootNote || (selectedNotes.length
        ? [...selectedNotes].sort((a, b) => a.absoluteSemitone - b.absoluteSemitone)[0]
        : null);

    const captureChord = () => {
        if (savedChords.length >= 9) {
            alert("Has alcanzado el límite de 9 elementos por hoja. Por favor, borra los elementos existentes o exporta tu documento antes de agregar más.");
            return;
        }
        if (selectedNotes.length === 0) return;

        // Calculate initial position (Grid-like placement)
        const count = savedChords.length;
        const col = count % 3;
        const row = Math.floor(count / 3);
        const startX = 50;
        const startY = 220; // Adjusted to clear header
        const gapX = 20;
        const gapY = 40;
        const width = 220; // Increased width
        const height = 300; // Increased height

        const x = startX + col * (width + gapX);
        const y = startY + row * (height + gapY);

        const newChord: SavedChord = { id: Date.now().toString(), name: detectChordName(effectiveRoot, selectedNotes, useFlats) || "Sin nombre", notes: [...selectedNotes], rootNote: effectiveRoot ? { ...effectiveRoot } : null, date: Date.now(), showIntervals: noteDisplayMode === 'intervals', useFlats, instrument: 'guitar', tuningId: chordTuningId, x, y };
        setSavedChords(prev => [...prev, newChord]); setViewMode('document');
    };

    const captureScale = () => {
        if (!selectedScaleRoot) return;
        if (savedChords.length >= 9) {
            alert("Has alcanzado el límite de 9 elementos por hoja.");
            return;
        }

        const count = savedChords.length;
        // Scales take up a full row, so we force them to start on a new row if possible or just append
        // Logic: Find the next available Y that clears existing items. 
        // For simplicity, we'll use the same grid logic but ensure it takes full width visually.
        // Actually, user wants it to occupy "space of 3 chords".

        const startX = 50;
        const startY = 220;
        const gapY = 40;
        const height = 300;

        // Find the lowest Y currently occupied
        let maxY = startY - (height + gapY);
        savedChords.forEach(c => {
            if (c.y > maxY) maxY = c.y;
        });

        const nextY = maxY + (height + gapY);

        const rootName = getScaleNoteName(selectedScaleRoot, selectedScaleRoot.absoluteSemitone, selectedScaleType, scaleUseFlats);
        const newScale: SavedChord = {
            id: Date.now().toString(),
            name: `${rootName} ${SCALE_TYPES[selectedScaleType].name}`,
            notes: [], // Scales don't store individual notes like chords, they generate them
            rootNote: selectedScaleRoot,
            date: Date.now(),
            showIntervals: false,
            useFlats: scaleUseFlats,
            instrument: 'guitar',
            tuningId: 'standard',
            x: startX,
            y: nextY,
            type: 'scale',
            scaleRoot: { ...selectedScaleRoot, accidental: scaleUseFlats ? 'b' : '#' },
            scaleType: selectedScaleType,
            fretRange: { start: scaleStartFret, end: scaleEndFret }
        };

        setSavedChords(prev => [...prev, newScale]);
        setViewMode('document');
    };

    const captureTab = () => {
        if (savedChords.length >= 9) {
            alert("Has alcanzado el límite de 9 elementos por hoja.");
            return;
        }
        const startY = 220;
        const gap = 30;
        // Place the tab below everything already on the sheet
        let maxBottom = startY - gap;
        savedChords.forEach(c => {
            const h = c.type === 'tab' && c.tab ? tabHeight(c.tab) + 40 : 300;
            if (c.y + h > maxBottom) maxBottom = c.y + h;
        });
        const snapshot = cloneScore(tabScore);
        const newTab: SavedChord = {
            id: Date.now().toString(),
            name: snapshot.title || 'Tablatura',
            notes: [],
            rootNote: null,
            date: Date.now(),
            showIntervals: false,
            useFlats,
            instrument: 'guitar',
            tuningId: 'standard',
            x: 40,
            y: maxBottom + gap,
            type: 'tab',
            tab: snapshot
        };
        setSavedChords(prev => [...prev, newTab]);
        setViewMode('document');
    };

    const updateSelectedChordStyle = (key: keyof ChordStyle, value: any) => { if (!selectedChordId) return; setSavedChords(prev => prev.map(c => c.id === selectedChordId ? { ...c, [key]: value } : c)); };

    const handleChordDragStart = (e: React.MouseEvent, id: string) => {
        e.stopPropagation(); setSelectedChordId(id); setDocToolMode('particular'); setSelectedGraphicId(null);
        const chord = savedChords.find(c => c.id === id); if (!chord) return;
        const startX = e.clientX; const startY = e.clientY; const initX = chord.x; const initY = chord.y;
        const onMouseMove = (ev: MouseEvent) => {
            const newX = initX + (ev.clientX - startX);
            const newY = initY + (ev.clientY - startY);
            setSavedChords(prev => prev.map(c => c.id === id ? { ...c, x: newX, y: newY } : c));
        };
        const onMouseUp = () => { window.removeEventListener('mousemove', onMouseMove); window.removeEventListener('mouseup', onMouseUp); };
        window.addEventListener('mousemove', onMouseMove); window.addEventListener('mouseup', onMouseUp);
    };
    const addGraphic = (type: 'square' | 'circle' | 'arrow' | 'text') => {
        const width = type === 'arrow' ? 40 : (type === 'text' ? 120 : 60); const height = type === 'arrow' ? 100 : (type === 'text' ? 40 : 60);
        const newGraphic: GraphicObject = { id: Date.now().toString(), type, x: 50, y: 50, width, height, rotation: 0, color: type === 'text' ? '#000000' : '#ef4444', filled: true, opacity: type === 'text' ? 1 : 0.8, text: type === 'text' ? 'Texto' : undefined, fontSize: 24, fontFamily: 'Sans', fontWeight: 'normal', textAlign: 'center' };
        setGraphics(prev => [...prev, newGraphic]); setSelectedGraphicId(newGraphic.id);
    };
    const updateGraphic = (id: string, key: keyof GraphicObject, value: any) => { setGraphics(prev => prev.map(g => g.id === id ? { ...g, [key]: value } : g)); };
    const handleGraphicDragStart = (e: React.MouseEvent, id: string) => {
        e.stopPropagation(); setSelectedGraphicId(id); setDocToolMode('graphics');
        const graphic = graphics.find(g => g.id === id); if (!graphic) return;
        const startX = e.clientX; const startY = e.clientY; const initX = graphic.x; const initY = graphic.y;
        const onMouseMove = (ev: MouseEvent) => { updateGraphic(id, 'x', initX + (ev.clientX - startX)); updateGraphic(id, 'y', initY + (ev.clientY - startY)); };
        const onMouseUp = () => { window.removeEventListener('mousemove', onMouseMove); window.removeEventListener('mouseup', onMouseUp); };
        window.addEventListener('mousemove', onMouseMove); window.addEventListener('mouseup', onMouseUp);
    };
    const handleGraphicResizeStart = (e: React.MouseEvent, id: string, handle: 'w' | 'h' | 'wh') => {
        e.stopPropagation(); const graphic = graphics.find(g => g.id === id); if (!graphic) return;
        const startX = e.clientX; const startY = e.clientY; const startW = graphic.width; const startH = graphic.height;
        const onMouseMove = (ev: MouseEvent) => {
            const dx = ev.clientX - startX; const dy = ev.clientY - startY;
            const rad = graphic.rotation * (Math.PI / 180);
            const localDx = dx * Math.cos(rad) + dy * Math.sin(rad); const localDy = -dx * Math.sin(rad) + dy * Math.cos(rad);
            if (handle === 'w' || handle === 'wh') updateGraphic(id, 'width', Math.max(20, startW + localDx));
            if (handle === 'h' || handle === 'wh') updateGraphic(id, 'height', Math.max(20, startH + localDy));
        };
        const onMouseUp = () => { window.removeEventListener('mousemove', onMouseMove); window.removeEventListener('mouseup', onMouseUp); };
        window.addEventListener('mousemove', onMouseMove); window.addEventListener('mouseup', onMouseUp);
    };
    const detectedChord = effectiveRoot ? detectChordName(effectiveRoot, selectedNotes, useFlats) : null;
    const suggestion = (effectiveRoot && noteDisplayMode === 'notes') ? getEnharmonicSuggestion(effectiveRoot, selectedNotes, useFlats) : null;
    const COLORS = ['#000000', '#ffffff', '#ef4444', '#3b82f6', '#eab308', '#22c55e', '#a855f7'];
    const selectedGraphic = graphics.find(g => g.id === selectedGraphicId);
    const selectedChord = savedChords.find(c => c.id === selectedChordId);
    const renderArrow = (g: GraphicObject) => {
        const w = g.width;
        const h = g.height;
        const headHeight = Math.min(h * 0.3, w * 1.5); // Arrow head height
        const shaftWidth = w * 0.4; // Width of the arrow shaft
        const shaftLeft = (w - shaftWidth) / 2;
        const shaftRight = (w + shaftWidth) / 2;

        return (
            <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
                <path
                    d={`M ${w / 2} 0 L ${w} ${headHeight} L ${shaftRight} ${headHeight} L ${shaftRight} ${h} L ${shaftLeft} ${h} L ${shaftLeft} ${headHeight} L 0 ${headHeight} Z`}
                    fill={g.filled ? g.color : 'none'}
                    stroke={g.color}
                    strokeWidth={g.filled ? "0" : "2"}
                    strokeLinejoin="round"
                />
            </svg>
        );
    };
    const getFontFamily = (font: string | undefined) => {
        if (font === 'Opus') return "'Opus Plain Chord Std', 'Times New Roman', serif";
        if (font === 'Serif') return "serif"; if (font === 'Mono') return "monospace"; return "sans-serif";
    }

    return (
        <div className="h-screen w-full flex flex-col bg-slate-950 text-white overflow-hidden relative font-sans">
            {showManual && <ManualModal onClose={() => setShowManual(false)} />}

            {/* HEADER */}
            <div className="bg-slate-900 border-b border-slate-800 p-3 flex items-center justify-between z-50 shadow-md shrink-0 h-16">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 cursor-pointer select-none"><span className="text-xl font-black tracking-tight"><span className="text-yellow-400">DeBoeck</span><span className="text-white">Chord</span><span className="text-yellow-400">Builder</span> <span className="text-xs text-slate-400 font-normal ml-1">V.2.0</span></span></div>
                    <div className="flex bg-slate-800 rounded-lg p-1 border border-slate-700 ml-4">
                        <button onClick={() => setViewMode('editor')} className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-2 ${viewMode === 'editor' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}><Guitar size={14} /> Edición de acordes</button>
                        <button onClick={() => setViewMode('scales')} className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-2 ${viewMode === 'scales' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}><Music size={14} /> Escalas</button>
                        <button onClick={() => setViewMode('tabs')} className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-2 ${viewMode === 'tabs' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}><AlignLeft size={14} /> Tablatura</button>
                        <button onClick={() => setViewMode('document')} className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-2 ${viewMode === 'document' ? 'bg-white text-slate-900 shadow' : 'text-slate-400 hover:text-white'}`}><FileText size={14} /> Documento</button>
                    </div>
                    <div className="hidden xl:flex items-center gap-4 ml-4 border-l border-slate-700 pl-4"><span className="text-[10px] text-slate-400 italic leading-tight max-w-[300px]">Esta app fue diseñada para complementar el material del libro "principios del chord-melody" del prof. A. C. De Boeck</span></div>
                </div>
                <div className="flex gap-3 items-center">
                    <button onClick={() => setShowManual(true)} className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-indigo-400 font-bold rounded-lg transition-colors" title="Manual de Usuario"><HelpCircle size={20} /> <span className="text-xs">Manual de Usuario</span></button>
                    {viewMode === 'document' && <button onClick={async () => { if (documentRef.current) { const dataUrl = await toPng(documentRef.current, { cacheBust: true, backgroundColor: '#ffffff' }); const link = document.createElement('a'); link.download = `DeBoeck-Sheet-${Date.now()}.png`; link.href = dataUrl; link.click(); } }} className="flex items-center gap-2 px-4 py-2 bg-white text-slate-900 font-bold rounded-lg shadow-lg"><Printer size={18} /> <span className="text-sm">Exportar A4</span></button>}
                </div>
            </div>

            {/* CONTENT */}
            <div className="flex-grow relative overflow-hidden bg-slate-950 flex flex-col">

                {/* --- EDITOR MODE --- */}
                <div className={`absolute inset-0 flex flex-col transition-transform duration-300 ${viewMode === 'editor' ? 'translate-x-0' : '-translate-x-full'}`}>
                    <div className="flex-grow relative flex flex-col items-center justify-start pt-4 overflow-y-auto" ref={fretboardContainerRef}>
                        <div className="z-40 mb-4 mt-4 bg-slate-800 p-2 rounded-2xl border border-slate-700 shadow-2xl flex items-stretch gap-2">
                            <div className="bg-indigo-600 rounded-xl px-8 py-3 flex flex-col items-center justify-center min-w-[180px]">
                                <span className="text-[10px] uppercase font-bold mb-1 text-indigo-200">Acorde</span>
                                <div className="text-3xl font-black text-white tracking-tight">{detectedChord || <span className="text-indigo-400">---</span>}</div>
                            </div>
                            <button onClick={captureChord} disabled={selectedNotes.length === 0} className="flex flex-col items-center justify-center gap-1 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all disabled:opacity-50 disabled:scale-95 hover:scale-105 min-w-[100px]">
                                <span className="text-[10px] uppercase text-indigo-200 font-bold">Capturar</span>
                                <Camera size={24} />
                            </button>
                        </div>
                        <Fretboard tuning={tuning} rootNote={effectiveRoot} selectedNotes={selectedNotes} onToggleNote={handleToggleNote} onNoteClick={handleNoteClick} noteDisplayMode={noteDisplayMode} useFlats={useFlats} accentColor={accentColor} showFretNumbers={showFretNumbers} showInlays={showInlays} startFret={1} fretCount={fretCount} showGhostNotes={false} interactiveNoteClick={setRootMode || enharmonicMode} />
                    </div>
                    <div className="bg-slate-900 border-t border-slate-800 flex flex-col z-50 h-[280px] shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
                        {/* ... Inspector Tabs and Content ... */}
                        <div className="flex items-center bg-slate-950 px-2 overflow-x-auto border-b border-slate-800">
                            <button onClick={() => setActiveTab('editor')} className={`flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors ${activeTab === 'editor' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-500'}`}><Type size={16} /> Edición</button>
                            <button onClick={() => setActiveTab('appearance')} className={`flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors ${activeTab === 'appearance' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-500'}`}><Settings2 size={16} /> Estilo</button>
                        </div>
                        <div className="flex-grow p-4 overflow-y-auto bg-slate-900 text-slate-300">
                            {activeTab === 'editor' ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl">
                                    <div className="space-y-3">
                                        <label className="text-xs font-bold text-slate-500 uppercase">Etiquetas y Enarmonía</label>
                                        <div className="flex flex-wrap gap-2">
                                            <button onClick={() => setNoteDisplayMode('intervals')} className={`px-3 py-2 rounded-lg text-xs font-bold border ${noteDisplayMode === 'intervals' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-800 border-slate-700'}`}>Intervalos</button>
                                            <button onClick={() => setNoteDisplayMode('notes')} className={`px-3 py-2 rounded-lg text-xs font-bold border ${noteDisplayMode === 'notes' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-800 border-slate-700'}`}>Notas</button>
                                            <button onClick={toggleGlobalFlats} title="Alternar sostenidos / bemoles en todo el acorde" className={`px-3 py-2 rounded-lg text-xs font-bold border ${useFlats ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-800 border-slate-700'}`}>{useFlats ? '♭ Bemoles' : '♯ Sostenidos'}</button>
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-xs font-bold text-slate-500 uppercase">Fundamental y Enarmonía Puntual</label>
                                        <div className="flex flex-wrap gap-2">
                                            <button onClick={() => { setSetRootMode(!setRootMode); setEnharmonicMode(false); }} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border ${setRootMode ? 'bg-amber-600 border-amber-400 text-white animate-pulse' : 'bg-slate-800 border-slate-700'}`}><MousePointer2 size={15} /> Definir Fundamental</button>
                                            <button onClick={() => { setEnharmonicMode(!enharmonicMode); setSetRootMode(false); }} title="Activa y toca cualquier nota para alternar ♯/♭ (o usa clic derecho)" className={`px-3 py-2 rounded-lg text-xs font-bold border ${enharmonicMode ? 'bg-amber-600 border-amber-400 text-white animate-pulse' : 'bg-slate-800 border-slate-700'}`}>Cambiar ♯/♭ (nota)</button>
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-xs font-bold text-slate-500 uppercase">Afinación</label>
                                        <select value={chordTuningId} onChange={(e) => changeChordTuning(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg text-xs font-bold px-3 py-2 text-white outline-none">
                                            {Object.values(TUNINGS).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-xs font-bold text-slate-500 uppercase">Herramientas</label>
                                        <div className="flex gap-2">
                                            <button onClick={() => playNotes(selectedNotes)} className="p-2 bg-slate-800 hover:bg-green-600 text-slate-300 hover:text-white rounded-lg border border-slate-700" title="Escuchar acorde"><Play size={20} fill="currentColor" /></button>
                                            <button onClick={() => { setSelectedNotes([]); setRootNote(null); }} className="p-2 bg-slate-800 hover:bg-red-900 text-slate-300 hover:text-white rounded-lg border border-slate-700" title="Limpiar diapasón"><Trash2 size={20} /></button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl">
                                    <div className="space-y-2"><label className="text-xs font-bold text-slate-500 uppercase">Color</label><div className="flex gap-3"><button onClick={() => setAccentColor('slate')} className="w-8 h-8 rounded-full bg-slate-600"></button><button onClick={() => setAccentColor('blue')} className="w-8 h-8 rounded-full bg-cyan-600"></button><button onClick={() => setAccentColor('gold')} className="w-8 h-8 rounded-full bg-amber-500"></button><button onClick={() => setAccentColor('pink')} className="w-8 h-8 rounded-full bg-pink-500"></button></div></div>
                                    <div className="space-y-2"><label className="text-xs font-bold text-slate-500 uppercase">Elementos</label><div className="flex flex-col gap-2"><button onClick={() => setShowFretNumbers(!showFretNumbers)} className="flex justify-between p-2 bg-slate-800 rounded text-sm">Trastes {showFretNumbers ? <ToggleRight /> : <ToggleLeft />}</button><button onClick={() => setShowInlays(!showInlays)} className="flex justify-between p-2 bg-slate-800 rounded text-sm">Puntos {showInlays ? <ToggleRight /> : <ToggleLeft />}</button></div></div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* SCALES EDITOR */}
                {viewMode === 'scales' && (
                    <div className="flex-grow flex flex-col overflow-hidden relative">
                        {/* Removed radial gradient to match app aesthetic */}

                        <div className="flex-grow flex flex-col items-center justify-center p-8 z-10 relative">
                            <div className="w-full max-w-5xl mb-6 flex items-center justify-between">
                                <div>
                                    <h2 className="text-3xl font-black text-white tracking-tight">Editor de Escalas</h2>
                                </div>
                                <div className="flex gap-3">
                                    <button onClick={captureScale} disabled={!selectedScaleRoot} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-indigo-900/50 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95"><Camera size={20} /> Capturar Escala</button>
                                </div>
                            </div>

                            {/* Controls */}
                            <div className="w-full max-w-5xl flex flex-wrap items-center gap-6 mb-6">
                                <div className="flex flex-col gap-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <label className="text-xs font-bold text-slate-400 uppercase">Fundamental</label>
                                        <button
                                            onClick={toggleScaleFlats}
                                            title="Alternar sostenidos / bemoles (enarmonía)"
                                            className="text-xs font-bold text-indigo-400 hover:text-white px-2 py-0.5 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700 transition-colors flex items-center gap-1"
                                        >
                                            <span>{scaleUseFlats ? '♭ Bemoles' : '♯ Sostenidos'}</span>
                                        </button>
                                    </div>
                                    <div className="flex gap-1">
                                        {NOTES.map((note, idx) => {
                                            const display = getNoteDisplay(note, scaleUseFlats, scaleUseFlats ? 'b' : '#');
                                            return (
                                                <button key={note}
                                                    onClick={() => setSelectedScaleRoot({ note: note as any, octave: 3, absoluteSemitone: idx, stringIndex: 5, fretNumber: 0, isRoot: true, accidental: scaleUseFlats ? 'b' : '#' })}
                                                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${selectedScaleRoot?.absoluteSemitone === idx ? 'bg-indigo-600 text-white shadow' : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'}`}
                                                >
                                                    {display}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="flex flex-col gap-1 min-w-[200px]">
                                    <label className="text-xs font-bold text-slate-400 uppercase">Tipo de Escala</label>
                                    <select value={selectedScaleType} onChange={(e) => setSelectedScaleType(e.target.value)} className="bg-slate-800 text-white text-sm rounded-md px-3 py-2 border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none">
                                        {Object.entries(SCALE_TYPES).map(([key, val]) => (
                                            <option key={key} value={key}>{val.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-slate-400 uppercase">Rango de Trastes</label>
                                    <div className="flex items-center gap-2">
                                        <input type="number" min="0" max="12" value={scaleStartFret} onChange={(e) => { const v = Number(e.target.value); if (!Number.isNaN(v)) setScaleStartFret(Math.max(0, Math.min(12, v))); }} className="w-12 bg-slate-800 text-white text-sm rounded-md px-2 py-1 border border-slate-700 text-center" />
                                        <span className="text-slate-500">-</span>
                                        <input type="number" min="0" max="12" value={scaleEndFret} onChange={(e) => { const v = Number(e.target.value); if (!Number.isNaN(v)) setScaleEndFret(Math.max(0, Math.min(12, v))); }} className="w-12 bg-slate-800 text-white text-sm rounded-md px-2 py-1 border border-slate-700 text-center" />
                                    </div>
                                </div>
                            </div>

                            {/* Fretboard Visualization */}
                            <div className="w-full max-w-5xl">
                                <ScaleFretboard rootNote={selectedScaleRoot} scaleType={selectedScaleType} useFlats={scaleUseFlats} startFret={scaleStartFret} endFret={scaleEndFret} />
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB EDITOR */}
                {viewMode === 'tabs' && <TabEditor score={tabScore} onChange={setTabScore} onCapture={captureTab} />}

                {/* --- DOCUMENT MODE --- */}
                <div className={`absolute inset-0 flex flex-col bg-slate-900 transition-transform duration-300 ${viewMode === 'document' ? 'translate-x-0' : 'translate-x-full'}`}>
                    <div className="bg-slate-800 border-b border-slate-700 p-2 flex flex-col gap-2 shrink-0 z-20 shadow-lg">
                        <div className="flex gap-1 bg-slate-900 p-1 rounded-lg w-fit">
                            <button onClick={() => { setDocToolMode('general'); setSelectedChordId(null); setSelectedGraphicId(null); }} className={`px-3 py-1.5 rounded text-xs font-bold flex items-center gap-2 ${docToolMode === 'general' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}><Layers size={14} /> General</button>
                            <button onClick={() => { setDocToolMode('particular'); setSelectedGraphicId(null); }} className={`px-3 py-1.5 rounded text-xs font-bold flex items-center gap-2 ${docToolMode === 'particular' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}><MousePointerClick size={14} /> Particular</button>
                            <button onClick={() => { setDocToolMode('graphics'); setSelectedChordId(null); }} className={`px-3 py-1.5 rounded text-xs font-bold flex items-center gap-2 ${docToolMode === 'graphics' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}><Shapes size={14} /> Gráficos</button>
                        </div>
                        <div className="flex items-center gap-4 h-12 px-2 overflow-x-auto text-sm">
                            {(docToolMode === 'general' || docToolMode === 'particular') && (
                                <>
                                    {docToolMode === 'particular' && !selectedChordId && <span className="text-xs text-amber-500 font-bold animate-pulse">Selecciona un acorde abajo</span>}
                                    <div className="flex items-center gap-2 border-r border-slate-600 pr-4">
                                        <span className="text-[10px] uppercase font-bold text-slate-500">Forma</span>
                                        <button onClick={() => docToolMode === 'general' ? setGlobalStyle({ ...globalStyle, noteShape: 'circle' }) : updateSelectedChordStyle('noteShape', 'circle')} className="p-1 hover:bg-slate-700 rounded"><Circle size={16} /></button>
                                        <button onClick={() => docToolMode === 'general' ? setGlobalStyle({ ...globalStyle, noteShape: 'square' }) : updateSelectedChordStyle('noteShape', 'square')} className="p-1 hover:bg-slate-700 rounded"><Square size={16} /></button>
                                        <button onClick={() => docToolMode === 'general' ? setGlobalStyle({ ...globalStyle, noteShape: 'triangle' }) : updateSelectedChordStyle('noteShape', 'triangle')} className="p-1 hover:bg-slate-700 rounded"><Triangle size={16} /></button>
                                    </div>
                                    {/* INTERVAL COLOR */}
                                    <div className="flex items-center gap-2 border-r border-slate-600 pr-4"><span className="text-[10px] uppercase font-bold text-slate-500">Intervalos</span><button onClick={() => docToolMode === 'general' ? setGlobalStyle({ ...globalStyle, noteColor: 'default' }) : updateSelectedChordStyle('noteColor', 'default')} className="w-4 h-4 rounded border border-slate-500 bg-white" title="Default"></button>{COLORS.filter(c => c !== '#ffffff').map(c => <button key={`int-${c}`} onClick={() => docToolMode === 'general' ? setGlobalStyle({ ...globalStyle, noteColor: c }) : updateSelectedChordStyle('noteColor', c)} className="w-4 h-4 rounded-full border border-slate-600" style={{ backgroundColor: c }}></button>)}</div>
                                    {/* ROOT COLOR */}
                                    <div className="flex items-center gap-2 border-r border-slate-600 pr-4"><span className="text-[10px] uppercase font-bold text-slate-500">Fundamental</span>{COLORS.map(c => <button key={`root-${c}`} onClick={() => docToolMode === 'general' ? setGlobalStyle({ ...globalStyle, rootColor: c }) : updateSelectedChordStyle('rootColor', c)} className="w-4 h-4 rounded-full border border-slate-600" style={{ backgroundColor: c }}></button>)}</div>
                                    <div className="flex items-center gap-2 border-r border-slate-600 pr-4"><span className="text-[10px] uppercase font-bold text-slate-500">Tamaño</span><input type="range" min="0.5" max="1.5" step="0.1" value={docToolMode === 'general' ? globalStyle.noteSize : (selectedChord?.noteSize ?? globalStyle.noteSize)} onChange={(e) => docToolMode === 'general' ? setGlobalStyle({ ...globalStyle, noteSize: parseFloat(e.target.value) }) : updateSelectedChordStyle('noteSize', parseFloat(e.target.value))} className="w-20 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer" /></div>

                                    {/* FONT CONTROLS */}
                                    <div className="flex items-center gap-2 border-r border-slate-600 pr-4">
                                        <span className="text-[10px] uppercase font-bold text-slate-500">Fuente</span>
                                        <select value={docToolMode === 'general' ? (globalStyle.fontFamily || 'Sans') : (selectedChord?.fontFamily || globalStyle.fontFamily || 'Sans')} onChange={(e) => docToolMode === 'general' ? setGlobalStyle({ ...globalStyle, fontFamily: e.target.value }) : updateSelectedChordStyle('fontFamily', e.target.value)} className="bg-slate-900 border border-slate-600 rounded text-xs h-6 px-1">
                                            <option value="Sans">Sans</option>
                                            <option value="Serif">Serif</option>
                                            <option value="Mono">Mono</option>
                                            <option value="Opus">Opus</option>
                                        </select>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] uppercase font-bold text-slate-500">T. Texto</span>
                                        <input type="range" min="0.5" max="2.0" step="0.1" value={docToolMode === 'general' ? (globalStyle.fontSize ?? 1) : (selectedChord?.fontSize ?? globalStyle.fontSize ?? 1)} onChange={(e) => docToolMode === 'general' ? setGlobalStyle({ ...globalStyle, fontSize: parseFloat(e.target.value) }) : updateSelectedChordStyle('fontSize', parseFloat(e.target.value))} className="w-20 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer" />
                                    </div>
                                </>
                            )}
                            {docToolMode === 'graphics' && (
                                <>
                                    <div className="flex items-center gap-2 border-r border-slate-600 pr-4"><button onClick={() => addGraphic('square')} className="flex gap-1 px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded text-xs font-bold"><Square size={14} /> +Cuadrado</button><button onClick={() => addGraphic('circle')} className="flex gap-1 px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded text-xs font-bold"><Circle size={14} /> +Círculo</button><button onClick={() => addGraphic('arrow')} className="flex gap-1 px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded text-xs font-bold"><Move size={14} /> +Flecha</button><button onClick={() => addGraphic('text')} className="flex gap-1 px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded text-xs font-bold"><Type size={14} /> +Texto</button></div>
                                    {selectedGraphicId ? (
                                        <div className="flex items-center gap-3">
                                            {selectedGraphic?.type === 'text' && (
                                                <>
                                                    <div className="flex flex-col w-24"><span className="text-[8px] uppercase text-slate-500">Contenido</span><input type="text" value={selectedGraphic.text} onChange={(e) => updateGraphic(selectedGraphicId, 'text', e.target.value)} className="w-full bg-slate-900 border border-slate-600 rounded text-xs px-1 h-5" /></div>
                                                    <div className="flex flex-col w-16"><span className="text-[8px] uppercase text-slate-500">Fuente</span><select value={selectedGraphic.fontFamily} onChange={(e) => updateGraphic(selectedGraphicId, 'fontFamily', e.target.value)} className="w-full bg-slate-900 border border-slate-600 rounded text-xs h-5"><option value="Opus">Opus</option><option value="Sans">Sans</option><option value="Serif">Serif</option><option value="Mono">Mono</option></select></div>
                                                    <div className="flex flex-col items-center"><span className="text-[8px] uppercase text-slate-500">Bold</span><button onClick={() => updateGraphic(selectedGraphicId, 'fontWeight', selectedGraphic.fontWeight === 'bold' ? 'normal' : 'bold')} className={`p-0.5 rounded ${selectedGraphic.fontWeight === 'bold' ? 'bg-indigo-600' : 'bg-slate-700'}`}><Bold size={12} /></button></div>
                                                    <div className="flex flex-col items-center gap-1">
                                                        <span className="text-[8px] uppercase text-slate-500">Alineación</span>
                                                        <div className="flex gap-0.5">
                                                            <button onClick={() => updateGraphic(selectedGraphicId, 'textAlign', 'left')} className={`p-0.5 rounded ${selectedGraphic.textAlign === 'left' ? 'bg-indigo-600' : 'bg-slate-700'}`}><AlignLeft size={12} /></button>
                                                            <button onClick={() => updateGraphic(selectedGraphicId, 'textAlign', 'center')} className={`p-0.5 rounded ${selectedGraphic.textAlign === 'center' || !selectedGraphic.textAlign ? 'bg-indigo-600' : 'bg-slate-700'}`}><AlignCenter size={12} /></button>
                                                            <button onClick={() => updateGraphic(selectedGraphicId, 'textAlign', 'right')} className={`p-0.5 rounded ${selectedGraphic.textAlign === 'right' ? 'bg-indigo-600' : 'bg-slate-700'}`}><AlignRight size={12} /></button>
                                                            <button onClick={() => updateGraphic(selectedGraphicId, 'textAlign', 'justify')} className={`p-0.5 rounded ${selectedGraphic.textAlign === 'justify' ? 'bg-indigo-600' : 'bg-slate-700'}`}><AlignJustify size={12} /></button>
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-col items-center w-16"><span className="text-[8px] uppercase text-slate-500">Tamaño</span><input type="range" min="8" max="72" value={selectedGraphic.fontSize} onChange={(e) => updateGraphic(selectedGraphicId, 'fontSize', parseInt(e.target.value))} className="w-full h-1" /></div>
                                                </>
                                            )}
                                            <div className="flex flex-col items-center"><span className="text-[8px] uppercase text-slate-500 mb-1">Color</span><div className="flex gap-1">{COLORS.map(c => <button key={c} onClick={() => updateGraphic(selectedGraphicId, 'color', c)} className="w-3 h-3 rounded-full" style={{ backgroundColor: c }}></button>)}</div></div>
                                            {selectedGraphic?.type !== 'text' && (<div className="flex flex-col items-center w-16"><span className="text-[8px] uppercase text-slate-500">Opacidad</span><input type="range" min="0.1" max="1" step="0.1" value={selectedGraphic?.opacity ?? 1} onChange={(e) => updateGraphic(selectedGraphicId, 'opacity', parseFloat(e.target.value))} className="w-full h-1" /></div>)}
                                            <div className="flex flex-col items-center w-16"><span className="text-[8px] uppercase text-slate-500 flex gap-1"><RotateCw size={8} /> Rotación</span><input type="range" min="0" max="360" value={selectedGraphic?.rotation || 0} onChange={(e) => updateGraphic(selectedGraphicId, 'rotation', parseInt(e.target.value))} className="w-full h-1" /></div>
                                            {/* Resize Handles (Allowed for all) */}
                                            <div className="flex items-center gap-2 border-l border-slate-600 pl-2"><div className="flex flex-col"><span className="text-[8px] uppercase text-slate-500">Ancho</span><input type="number" value={selectedGraphic?.width || 0} onChange={(e) => updateGraphic(selectedGraphicId, 'width', parseInt(e.target.value))} className="w-10 bg-slate-900 border border-slate-600 rounded text-[10px] px-1" /></div><div className="flex flex-col"><span className="text-[8px] uppercase text-slate-500">Alto</span><input type="number" value={selectedGraphic?.height || 0} onChange={(e) => updateGraphic(selectedGraphicId, 'height', parseInt(e.target.value))} className="w-10 bg-slate-900 border border-slate-600 rounded text-[10px] px-1" /></div></div>
                                            <button onClick={() => setGraphics(prev => prev.filter(g => g.id !== selectedGraphicId))} className="text-red-400 hover:text-red-300 ml-2"><Trash2 size={16} /></button>
                                        </div>
                                    ) : <span className="text-xs text-slate-500 italic">Clic en objeto para editar</span>}
                                </>
                            )}
                        </div>
                    </div>

                    {/* CANVAS */}
                    <div className="flex-grow overflow-auto bg-slate-800 flex justify-center p-8 relative" onClick={() => { setSelectedChordId(null); setSelectedGraphicId(null); }}>
                        {/* Gap set to 10px for 4 items */}
                        <div ref={documentRef} className="bg-white text-black shadow-2xl relative transition-transform origin-top" style={{ width: '210mm', minHeight: '297mm', padding: '20mm', position: 'relative' }}>
                            {/* Graphics Layer - Z-Index 20 */}
                            <div className="absolute inset-0 z-20 overflow-hidden pointer-events-none">
                                {graphics.map(g => (
                                    <div key={g.id} onMouseDown={(e) => handleGraphicDragStart(e, g.id)} onClick={(e) => { e.stopPropagation(); setSelectedGraphicId(g.id); setDocToolMode('graphics'); }}
                                        className={`absolute pointer-events-auto cursor-move group ${selectedGraphicId === g.id ? 'ring-1 ring-indigo-500 ring-offset-2' : ''} ${g.type === 'circle' ? 'rounded-full' : ''}`}
                                        style={{ left: g.x, top: g.y, width: g.width, height: g.height, transform: `rotate(${g.rotation}deg)`, backgroundColor: (g.type !== 'arrow' && g.type !== 'text' && g.filled) ? g.color : 'transparent', border: (g.type !== 'arrow' && g.type !== 'text' && !g.filled) ? `2px solid ${g.color}` : 'none', opacity: g.opacity, color: g.color, fontFamily: getFontFamily(g.fontFamily), fontSize: g.fontSize, fontWeight: g.fontWeight, textAlign: g.textAlign || 'center', display: 'flex', alignItems: 'center', justifyContent: g.textAlign === 'left' ? 'flex-start' : (g.textAlign === 'right' ? 'flex-end' : 'center'), whiteSpace: 'normal' }}
                                    >
                                        {g.type === 'circle' && <div className="w-full h-full rounded-full" style={{ backgroundColor: g.color }}></div>}
                                        {g.type === 'square' && <div className="w-full h-full" style={{ backgroundColor: g.color }}></div>}
                                        {g.type === 'arrow' && renderArrow(g)}
                                        {g.type === 'text' && <span>{g.text}</span>}
                                        {selectedGraphicId === g.id && (
                                            <>
                                                <div onMouseDown={(e) => handleGraphicResizeStart(e, g.id, 'w')} className="absolute right-[-5px] top-1/2 -translate-y-1/2 w-3 h-3 bg-white border border-indigo-500 rounded-full cursor-ew-resize z-20 hover:scale-125"></div>
                                                <div onMouseDown={(e) => handleGraphicResizeStart(e, g.id, 'h')} className="absolute bottom-[-5px] left-1/2 -translate-x-1/2 w-3 h-3 bg-white border border-indigo-500 rounded-full cursor-ns-resize z-20 hover:scale-125"></div>
                                                <div onMouseDown={(e) => handleGraphicResizeStart(e, g.id, 'wh')} className="absolute bottom-[-5px] right-[-5px] w-3 h-3 bg-indigo-500 border border-white cursor-nwse-resize z-20 hover:scale-125"></div>
                                            </>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <div className="w-full border-b-2 border-black pb-4 mb-8 flex justify-between items-end relative z-10 pointer-events-none">
                                <div className="flex flex-col w-full mr-8 pointer-events-auto"><input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className="text-3xl font-bold font-serif outline-none bg-transparent placeholder-gray-300 w-full text-black" /><input value={docSubtitle} onChange={(e) => setDocSubtitle(e.target.value)} className="text-sm text-gray-500 mt-1 outline-none bg-transparent w-full" /></div>
                                <div className="text-right whitespace-nowrap"><p className="font-bold text-sm"><span className="text-black">DeBoeck</span><span className="text-indigo-600">ChordBuilder</span></p></div>
                            </div>
                            {savedChords.map((chord, idx) => {
                                const style = {
                                    shape: chord.noteShape || globalStyle.noteShape,
                                    color: chord.noteColor !== undefined ? chord.noteColor : globalStyle.noteColor,
                                    rootColor: chord.rootColor !== undefined ? chord.rootColor : globalStyle.rootColor,
                                    size: chord.noteSize || globalStyle.noteSize,
                                    fontFamily: chord.fontFamily || globalStyle.fontFamily,
                                    fontSize: chord.fontSize || globalStyle.fontSize
                                };
                                return (
                                    <div key={chord.id} onMouseDown={(e) => handleChordDragStart(e, chord.id)}
                                        className={`absolute rounded p-2 transition-shadow cursor-move z-10 ${selectedChordId === chord.id ? 'ring-2 ring-indigo-500 bg-indigo-50/50' : ''}`}
                                        style={{ left: chord.x, top: chord.y }}
                                    >
                                        {chord.type === 'tab'
                                            ? <TabSnapshot data={chord} onDelete={() => setSavedChords(prev => prev.filter(c => c.id !== chord.id))} isSelected={selectedChordId === chord.id} onClick={() => { setSelectedChordId(chord.id); setDocToolMode('particular'); setSelectedGraphicId(null); }} />
                                            : <ChordSnapshot data={chord} generalFingeringMode={generalMode} onDelete={() => setSavedChords(prev => prev.filter(c => c.id !== chord.id))} styleShape={style.shape} styleColor={style.color} styleRootColor={style.rootColor} styleSize={style.size} styleFontFamily={style.fontFamily} styleFontSize={style.fontSize} isSelected={selectedChordId === chord.id} onClick={() => { setSelectedChordId(chord.id); setDocToolMode('particular'); setSelectedGraphicId(null); }} />}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default App;
