import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Expand,
  FolderKanban,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { db, handleFirestoreError, OperationType, TELEGRAM_HANDLE, TELEGRAM_URL } from '../firebase';
import {
  FIELD_LIMITS,
  type GalleryCollection,
  type GalleryFrame,
  type Product,
} from '../types';
import { compressImageFile } from '../utils/imageCompress';
import { formatETB } from '../utils/currency';
import { ProductVisual } from './ProductVisual';

interface GalleriesViewProps {
  products: Product[];
  galleryFrames: GalleryFrame[];
  activeLightboxFrame: GalleryFrame | null;
  onOpenLightbox: (frame: GalleryFrame) => void;
  onCloseLightbox: () => void;
  onAddToCart: (product: Product, qty?: number) => void;
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  openAddModalOnMount?: boolean;
  onConsumeOpenAddModal?: () => void;
  managementMode?: boolean;
  externalSearchQuery?: string;
}

const COLLECTIONS: ('All' | GalleryCollection)[] = [
  'All',
  'Workstations & Display',
  'Printing & Archival Paper',
  'Executive Stationery',
  'Import Warehouse & Peripherals',
];

const GALLERY_COLLECTION_OPTIONS: GalleryCollection[] = [
  'Workstations & Display',
  'Printing & Archival Paper',
  'Executive Stationery',
  'Import Warehouse & Peripherals',
];

export function GalleriesView({
  products,
  galleryFrames,
  activeLightboxFrame,
  onOpenLightbox,
  onCloseLightbox,
  onAddToCart,
  user,
  isAdmin,
  onSignIn,
  openAddModalOnMount,
  onConsumeOpenAddModal,
  managementMode = false,
  externalSearchQuery = '',
}: GalleriesViewProps) {
  const [selectedCollection, setSelectedCollection] =
    useState<'All' | GalleryCollection>('All');
  const [lightboxFullBleed, setLightboxFullBleed] = useState(false);

  // Add / Edit Picture Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFrame, setEditingFrame] = useState<GalleryFrame | null>(null);
  const [title, setTitle] = useState('');
  const [collectionName, setCollectionName] = useState<GalleryCollection>(
    'Workstations & Display'
  );
  const [caption, setCaption] = useState('');
  const [technicalNote, setTechnicalNote] = useState('');
  const [origin, setOrigin] = useState('Showroom Direct Import');
  const [imageUrl, setImageUrl] = useState('');
  const [linkedProductId, setLinkedProductId] = useState('');
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload');
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (openAddModalOnMount) {
      openCreateModal();
      onConsumeOpenAddModal?.();
    }
  }, [openAddModalOnMount]);

  const visibleFrames = useMemo(() => {
    const q = externalSearchQuery.trim().toLowerCase();
    return galleryFrames.filter((f) => {
      const matchCol =
        selectedCollection === 'All' || f.collection === selectedCollection;
      const matchQ =
        !q ||
        f.title.toLowerCase().includes(q) ||
        f.caption.toLowerCase().includes(q) ||
        f.origin.toLowerCase().includes(q) ||
        f.technicalNote.toLowerCase().includes(q);
      return matchCol && matchQ;
    });
  }, [galleryFrames, selectedCollection, externalSearchQuery]);

  const currentIndex = activeLightboxFrame
    ? galleryFrames.findIndex((f) => f.id === activeLightboxFrame.id)
    : -1;

  const navigateLightbox = (dir: -1 | 1) => {
    if (currentIndex < 0) return;
    const nextIdx =
      (currentIndex + dir + galleryFrames.length) % galleryFrames.length;
    onOpenLightbox(galleryFrames[nextIdx]);
  };

  useEffect(() => {
    if (!activeLightboxFrame) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseLightbox();
      if (e.key === 'ArrowLeft') navigateLightbox(-1);
      if (e.key === 'ArrowRight') navigateLightbox(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const linkedProduct = activeLightboxFrame?.linkedProductId
    ? products.find((p) => p.id === activeLightboxFrame.linkedProductId)
    : undefined;

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const openCreateModal = () => {
    setEditingFrame(null);
    setTitle('');
    setCollectionName('Workstations & Display');
    setCaption('');
    setTechnicalNote('');
    setOrigin('Showroom Direct Import');
    setImageUrl('');
    setLinkedProductId('');
    setImageMode('upload');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (frame: GalleryFrame) => {
    setEditingFrame(frame);
    setTitle(frame.title);
    setCollectionName(frame.collection);
    setCaption(frame.caption);
    setTechnicalNote(frame.technicalNote);
    setOrigin(frame.origin);
    setImageUrl(frame.imageUrl);
    setLinkedProductId(frame.linkedProductId || '');
    setImageMode(frame.imageUrl.startsWith('data:') ? 'upload' : 'url');
    setFormError(null);
    setModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setCompressing(true);
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to process image file.'
      );
    } finally {
      setCompressing(false);
    }
  };

  const handleSavePicture = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      onSignIn();
      return;
    }

    const cleanTitle = title.trim();
    const cleanCaption = caption.trim();
    const cleanNote = technicalNote.trim().slice(0, FIELD_LIMITS.GALLERY_NOTE_MAX);
    const cleanOrigin = origin.trim().slice(0, FIELD_LIMITS.GALLERY_ORIGIN_MAX) || 'Showroom Import';
    const cleanImage = imageUrl.trim();

    if (cleanTitle.length < 2 || cleanTitle.length > FIELD_LIMITS.NAME_MAX) {
      setFormError(`Title must be 2–${FIELD_LIMITS.NAME_MAX} characters.`);
      return;
    }
    if (cleanCaption.length < 2 || cleanCaption.length > FIELD_LIMITS.DESCRIPTION_MAX) {
      setFormError(`Description must be 2–${FIELD_LIMITS.DESCRIPTION_MAX} characters.`);
      return;
    }
    if (!cleanImage) {
      setFormError('Please upload a picture or provide an image URL.');
      return;
    }
    if (cleanImage.length > FIELD_LIMITS.IMAGE_URL_MAX) {
      setFormError('Compressed image exceeds size limit. Please select a smaller image.');
      return;
    }

    setSaving(true);
    try {
      if (editingFrame) {
        const ref = doc(db, 'galleries', editingFrame.id);
        await updateDoc(ref, {
          title: cleanTitle,
          collection: collectionName,
          caption: cleanCaption,
          technicalNote: cleanNote,
          origin: cleanOrigin,
          imageUrl: cleanImage,
          linkedProductId: linkedProductId || '',
          updatedAt: serverTimestamp(),
        });
        showNotice(`Updated "${cleanTitle}" in gallery.`);
      } else {
        const newId = `gal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const ref = doc(db, 'galleries', newId);
        await setDoc(ref, {
          title: cleanTitle,
          collection: collectionName,
          caption: cleanCaption,
          technicalNote: cleanNote,
          origin: cleanOrigin,
          imageUrl: cleanImage,
          linkedProductId: linkedProductId || '',
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showNotice(`Added "${cleanTitle}" to gallery.`);
      }
      setModalOpen(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'galleries');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFrame = async (frame: GalleryFrame) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'galleries', frame.id));
      setConfirmDeleteId(null);
      showNotice(`Removed "${frame.title}" from gallery.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `galleries/${frame.id}`);
    }
  };

  const customUploadCount = useMemo(
    () => galleryFrames.filter((f) => f.isCustom).length,
    [galleryFrames]
  );
  const linkedSkuCount = useMemo(
    () => galleryFrames.filter((f) => Boolean(f.linkedProductId)).length,
    [galleryFrames]
  );

  return (
    <div className={managementMode ? 'space-y-6 pb-10' : 'space-y-8 py-6 sm:py-10 pb-16'}>
      {/* Header & Add Picture Action */}
      <div
        className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          managementMode ? '' : 'border-b border-stone-200 dark:border-slate-800 pb-6'
        }`}
      >
        <div>
          {!managementMode && (
            <p className="text-xs font-mono text-stone-500 dark:text-slate-400">
              Visual Catalog · Full-Screen Showroom Photography &amp; Descriptions
            </p>
          )}
          <h1
            className={
              managementMode
                ? 'font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight'
                : 'mt-1 font-display text-3xl sm:text-4xl font-bold text-stone-900 dark:text-white [text-wrap:balance]'
            }
          >
            {managementMode
              ? 'Gallery Manager'
              : 'Showroom, Hardware & Stationery Galleries'}
          </h1>
          <p
            className={
              managementMode
                ? 'text-xs text-slate-500 dark:text-slate-400 mt-0.5'
                : 'mt-2 text-sm text-stone-600 dark:text-slate-300 max-w-2xl'
            }
          >
            {managementMode
              ? 'Upload showroom photography, manage product-linked visuals, and curate full-screen descriptions'
              : 'Inspect our imported workstation displays, monochrome laser print bays, archival stationery collections, and custom-uploaded showroom photography in full screen.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {managementMode && isAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#1D5BF5] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shadow-xs"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Add Picture &amp; Description</span>
            </button>
          )}

          {!managementMode && (
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0E6648] dark:text-emerald-400 text-xs sm:text-sm font-medium hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              <span>{TELEGRAM_HANDLE}</span>
            </a>
          )}
        </div>
      </div>

      {/* Admin 4-Card KPI Strip matching Inventory & Analytics Dashboards */}
      {managementMode && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
            <div className="w-12 h-12 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
                {galleryFrames.length}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Total gallery photos
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
            <div className="w-12 h-12 rounded-full bg-[#1D5BF5] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
                {customUploadCount}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Custom uploaded items
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
            <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
                {linkedSkuCount}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Linked to store SKUs
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/75 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-2xs">
            <div className="w-12 h-12 rounded-full bg-violet-600 text-white flex items-center justify-center shrink-0">
              <FolderKanban className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">
                {GALLERY_COLLECTION_OPTIONS.length}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Curated collections
              </p>
            </div>
          </div>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm font-medium flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Collection Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Gallery Collections"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        {COLLECTIONS.map((col) => {
          const active = selectedCollection === col;
          return (
            <button
              key={col}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCollection(col)}
              className={`min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-full transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? managementMode
                    ? 'bg-[#1D5BF5] text-white shadow-2xs'
                    : 'bg-[#0E6648] text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {col === 'All' ? `All Galleries (${galleryFrames.length})` : col}
            </button>
          );
        })}
      </div>

      {/* Responsive Full-Width Gallery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {visibleFrames.map((frame, index) => {
          const isWide =
            frame.aspectRatio === '16:9' && selectedCollection === 'All' && index % 5 === 0;
          const matchedProduct = frame.linkedProductId
            ? products.find((p) => p.id === frame.linkedProductId)
            : undefined;

          return (
            <motion.article
              key={frame.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className={`group flex flex-col justify-between bg-white dark:bg-slate-900 border rounded-2xl overflow-hidden hover:shadow-lg dark:hover:shadow-black/40 transition-shadow ${
                managementMode
                  ? 'border-slate-200/75 dark:border-slate-800 shadow-2xs'
                  : 'border-stone-200 dark:border-slate-800'
              } ${isWide ? 'md:col-span-2' : ''}`}
            >
              <button
                type="button"
                onClick={() => onOpenLightbox(frame)}
                className={`relative block w-full text-left focus-visible:outline-2 ${
                  managementMode
                    ? 'focus-visible:outline-[#1D5BF5]'
                    : 'focus-visible:outline-emerald-700'
                }`}
              >
                <ProductVisual
                  imageUrl={frame.imageUrl}
                  title={frame.title}
                  subtitle={frame.origin}
                  specs={frame.technicalNote}
                  iconType={frame.fallbackIcon}
                  className={isWide ? 'aspect-[16/9] w-full' : 'aspect-[4/3] w-full'}
                />
                <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-950/75 text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  <Expand className="w-3.5 h-3.5" />
                  <span>Full Screen</span>
                </span>
              </button>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-stone-500 dark:text-slate-400">
                    <span className="truncate">{frame.collection}</span>
                    <span className="shrink-0 truncate max-w-[140px]">{frame.origin}</span>
                  </div>
                  <h2 className="mt-2 font-display text-lg font-semibold text-stone-900 dark:text-white">
                    {frame.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                    {frame.caption}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-stone-500 dark:text-slate-400 truncate">
                    {frame.technicalNote || frame.origin}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {managementMode && isAdmin && frame.isCustom && (
                      <>
                        <button
                          type="button"
                          aria-label={`Edit ${frame.title}`}
                          onClick={() => openEditModal(frame)}
                          className="p-2 rounded-lg text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === frame.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteFrame(frame)}
                            className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete ${frame.title}`}
                            onClick={() => setConfirmDeleteId(frame.id)}
                            className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenLightbox(frame)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs font-medium text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      Full View
                    </button>
                    {matchedProduct && matchedProduct.stockCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onAddToCart(matchedProduct, 1)}
                        className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-white text-xs font-semibold transition-colors whitespace-nowrap ${
                          managementMode
                            ? 'bg-[#1D5BF5] hover:bg-blue-700'
                            : 'bg-[#0E6648] hover:bg-[#0A533A]'
                        }`}
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Order</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Edge-to-Edge Full-Screen Lightbox Modal */}
      <AnimatePresence>
        {activeLightboxFrame && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeLightboxFrame.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 w-screen h-screen bg-black flex flex-col justify-between"
          >
            {/* Floating Top Overlay Bar */}
            <div className="relative z-20 flex items-center justify-between gap-4 px-4 sm:px-8 py-4 bg-gradient-to-b from-black/85 to-transparent text-white">
              <div className="min-w-0">
                <p className="text-xs font-mono text-stone-300 truncate">
                  {activeLightboxFrame.collection} · {activeLightboxFrame.origin}
                </p>
                <h2 className="font-display text-lg sm:text-xl font-semibold truncate">
                  {activeLightboxFrame.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline text-xs font-mono text-stone-300 mr-1 tabular-nums">
                  {currentIndex + 1} / {galleryFrames.length}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxFullBleed((v) => !v)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors whitespace-nowrap"
                >
                  {lightboxFullBleed ? 'Fit Frame' : 'Fill Screen'}
                </button>
                <button
                  type="button"
                  onClick={onCloseLightbox}
                  aria-label="Close gallery lightbox"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Full-Screen Media Stage */}
            <div className="absolute inset-0 flex items-center justify-center">
              <button
                type="button"
                aria-label="Previous gallery frame"
                onClick={() => navigateLightbox(-1)}
                className="absolute left-3 sm:left-6 z-20 inline-flex items-center justify-center w-12 h-12 rounded-full bg-black/60 hover:bg-black/85 border border-white/20 text-white transition-colors"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              {activeLightboxFrame.imageUrl ? (
                <img
                  src={activeLightboxFrame.imageUrl}
                  alt={activeLightboxFrame.title}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full transition-all duration-300 ${
                    lightboxFullBleed ? 'object-cover' : 'object-contain p-2 sm:p-12'
                  }`}
                />
              ) : (
                <div className="w-full max-w-4xl aspect-[16/10] mx-4 rounded-2xl overflow-hidden border border-white/15">
                  <ProductVisual
                    imageUrl=""
                    title={activeLightboxFrame.title}
                    subtitle={activeLightboxFrame.origin}
                    specs={activeLightboxFrame.technicalNote}
                    iconType={activeLightboxFrame.fallbackIcon}
                    className="w-full h-full"
                    zoomOnHover={false}
                  />
                </div>
              )}

              <button
                type="button"
                aria-label="Next gallery frame"
                onClick={() => navigateLightbox(1)}
                className="absolute right-3 sm:right-6 z-20 inline-flex items-center justify-center w-12 h-12 rounded-full bg-black/60 hover:bg-black/85 border border-white/20 text-white transition-colors"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Floating Bottom Description & Direct Order Bar */}
            <div className="relative z-20 px-4 sm:px-8 py-5 bg-gradient-to-t from-black/90 via-black/70 to-transparent flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
              <div className="max-w-3xl space-y-1">
                <p className="text-sm sm:text-base text-stone-100 leading-relaxed">
                  {activeLightboxFrame.caption}
                </p>
                {activeLightboxFrame.technicalNote && (
                  <p className="text-xs font-mono text-stone-300">
                    {activeLightboxFrame.technicalNote}
                  </p>
                )}
              </div>

              {linkedProduct && (
                <div className="flex items-center gap-3 shrink-0 bg-black/60 border border-white/15 rounded-xl px-4 py-2.5">
                  <div className="text-right">
                    <span className="block text-xs text-stone-300">
                      {linkedProduct.stockCount} in stock
                    </span>
                    <span className="font-mono tabular-nums text-base font-bold">
                      {formatETB(linkedProduct.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={linkedProduct.stockCount <= 0}
                    onClick={() => {
                      onAddToCart(linkedProduct, 1);
                      onCloseLightbox();
                    }}
                    className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0E6648] hover:bg-[#0A533A] disabled:bg-slate-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Bag</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add / Edit Picture & Description Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingFrame ? 'Edit Gallery Picture' : 'Add Picture & Description'}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/65 dark:bg-black/80 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSavePicture}
              className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-stone-900 dark:text-white">
                    {editingFrame ? 'Edit Gallery Picture' : 'Add Picture & Description'}
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                    Upload a photo from your device or paste an image link with full details.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              {/* Image Source Switcher */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-600 dark:text-slate-300">
                    Picture Source
                  </span>
                  <div className="inline-flex rounded-lg p-0.5 bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setImageMode('upload')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                        imageMode === 'upload'
                          ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-white shadow-xs'
                          : 'text-stone-600 dark:text-slate-400'
                      }`}
                    >
                      Upload Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageMode('url')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                        imageMode === 'url'
                          ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-white shadow-xs'
                          : 'text-stone-600 dark:text-slate-400'
                      }`}
                    >
                      Image URL
                    </button>
                  </div>
                </div>

                {imageMode === 'upload' ? (
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full min-h-[120px] rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1D5BF5] dark:hover:border-blue-400 bg-slate-50 dark:bg-slate-800/50 flex flex-col items-center justify-center gap-2 p-4 transition-colors"
                    >
                      <Upload className="w-6 h-6 text-[#1D5BF5] dark:text-blue-400" />
                      <span className="text-sm font-medium text-stone-800 dark:text-slate-200">
                        {compressing
                          ? 'Optimizing photo...'
                          : imageUrl
                            ? 'Choose a different photo'
                            : 'Click to select a photo from your device'}
                      </span>
                      <span className="text-xs text-stone-500 dark:text-slate-400">
                        JPG, PNG, or WebP · Automatically compressed for fast loading
                      </span>
                    </button>
                  </div>
                ) : (
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://example.com/showroom-photo.jpg"
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                  />
                )}

                {imageUrl && (
                  <div className="relative rounded-xl overflow-hidden border border-stone-200 dark:border-slate-700 aspect-[16/9] bg-stone-100 dark:bg-slate-800">
                    <img
                      src={imageUrl}
                      alt="Selected preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-600 dark:text-slate-300 mb-1">
                    Picture Title
                  </label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.NAME_MAX}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. HP EliteBook Container Arrival Batch"
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-slate-300 mb-1">
                    Gallery Collection
                  </label>
                  <select
                    value={collectionName}
                    onChange={(e) =>
                      setCollectionName(e.target.value as GalleryCollection)
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                  >
                    {GALLERY_COLLECTION_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-slate-300 mb-1">
                    Link to Catalog Product (Optional)
                  </label>
                  <select
                    value={linkedProductId}
                    onChange={(e) => setLinkedProductId(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                  >
                    <option value="">No linked product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} · {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-600 dark:text-slate-300 mb-1">
                    Picture Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    maxLength={FIELD_LIMITS.DESCRIPTION_MAX}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Describe the hardware, stationery set, condition, wholesale availability, or showroom details..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-slate-300 mb-1">
                    Technical Spec / Highlight (Optional)
                  </label>
                  <input
                    maxLength={FIELD_LIMITS.GALLERY_NOTE_MAX}
                    value={technicalNote}
                    onChange={(e) => setTechnicalNote(e.target.value)}
                    placeholder="e.g. 16GB RAM · Factory Sealed"
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-slate-300 mb-1">
                    Showroom / Batch Origin
                  </label>
                  <input
                    maxLength={FIELD_LIMITS.GALLERY_ORIGIN_MAX}
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="Showroom Direct Import"
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-stone-200 dark:border-slate-700 text-sm font-medium text-stone-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || compressing}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#1D5BF5] hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>
                    {saving
                      ? 'Saving...'
                      : editingFrame
                        ? 'Save Changes'
                        : 'Publish to Gallery'}
                  </span>
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
