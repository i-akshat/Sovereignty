import React, { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  CheckSquare,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Paperclip,
  Quote,
  Strikethrough,
  Table as TableIcon,
  Underline as UnderlineIcon,
} from 'lucide-react';
import type { Attachment } from '../../types/sovereignty';
import { readFileAsAttachment } from '../../utils/attachments';

interface RichEditorProps {
  initialHtml: string;
  placeholder?: string;
  onChangeHtml: (html: string) => void;
  onAttachFile?: (attachment: Attachment) => void;
  onError?: (message: string) => void;
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
  wordCount?: number;
  readingTimeMinutes?: number;
  saveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  editable?: boolean;
  paperStyle?: 'ruled' | 'ivory' | 'night';
  onTyping?: (typing: boolean) => void;
}

export const RichEditor: React.FC<RichEditorProps> = ({
  initialHtml,
  placeholder = 'Write freely. Every thought remains private on your device unless you choose to publish it...',
  onChangeHtml,
  onAttachFile,
  onError,
  focusMode = false,
  onToggleFocusMode,
  wordCount,
  readingTimeMinutes,
  saveStatus = 'saved',
  editable = true,
  paperStyle = 'ivory',
  onTyping,
}) => {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Highlight,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: 'noopener noreferrer nofollow' },
      }),
      Image.configure({ inline: false, allowBase64: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder }),
    ],
    content: initialHtml,
    editable,
    onUpdate: ({ editor: ed }) => {
      onChangeHtml(ed.getHTML());
      onTyping?.(true);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const onFocus = () => onTyping?.(true);
    const onBlur = () => onTyping?.(false);
    editor.on('focus', onFocus);
    editor.on('blur', onBlur);
    return () => {
      editor.off('focus', onFocus);
      editor.off('blur', onBlur);
    };
  }, [editor, onTyping]);

  // Sync external initialHtml when switching documents or applying a template
  const lastExternalRef = useRef(initialHtml);
  useEffect(() => {
    if (!editor) return;
    if (initialHtml !== lastExternalRef.current && initialHtml !== editor.getHTML()) {
      editor.commands.setContent(initialHtml, false);
    }
    lastExternalRef.current = initialHtml;
  }, [initialHtml, editor]);

  if (!editor) return null;

  const ToolbarBtn: React.FC<{
    active?: boolean;
    label: string;
    onClick: () => void;
    children: React.ReactNode;
  }> = ({ active, label, onClick, children }) => (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`p-2 min-w-[34px] min-h-[34px] rounded-[var(--radius-xs)] flex items-center justify-center transition-colors cursor-pointer ${
        active
          ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)]'
          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-interactive)]'
      }`}
    >
      {children}
    </button>
  );

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const att = await readFileAsAttachment(file);
      editor.chain().focus().setImage({ src: att.dataUrl, alt: att.name }).run();
      onAttachFile?.(att);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Unable to attach image.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const att = await readFileAsAttachment(file);
      onAttachFile?.(att);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Unable to attach file.');
    }
  };

  const applyLink = () => {
    if (!linkUrl.trim()) {
      editor.chain().focus().unsetLink().run();
    } else {
      const safe = /^https?:\/\//i.test(linkUrl.trim())
        ? linkUrl.trim()
        : `https://${linkUrl.trim()}`;
      editor.chain().focus().setLink({ href: safe }).run();
    }
    setLinkUrl('');
    setLinkPromptOpen(false);
  };

  return (
    <div className="journal-writing-surface flex flex-col rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] overflow-hidden">
      {/* Toolbar */}
      <div role="toolbar" aria-label="Writing tools" className="journal-toolbar flex flex-wrap items-center gap-0.5 px-2.5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80">
        <ToolbarBtn
          label="Heading 1"
          active={editor.isActive('heading', { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Heading 2"
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Heading 3"
          active={editor.isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="w-4 h-4" />
        </ToolbarBtn>

        <span className="w-px h-5 bg-[var(--border-subtle)] mx-1" aria-hidden="true" />

        <ToolbarBtn
          label="Bold"
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Italic"
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Underline"
          active={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Strikethrough"
          active={editor.isActive('strike')}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Highlight"
          active={editor.isActive('highlight')}
          onClick={() => editor.chain().focus().toggleHighlight().run()}
        >
          <Highlighter className="w-4 h-4" />
        </ToolbarBtn>

        <span className="w-px h-5 bg-[var(--border-subtle)] mx-1" aria-hidden="true" />

        <ToolbarBtn
          label="Bullet list"
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Numbered list"
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Checklist"
          active={editor.isActive('taskList')}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          <CheckSquare className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Blockquote"
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Code block"
          active={editor.isActive('codeBlock')}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          <Code className="w-4 h-4" />
        </ToolbarBtn>

        <span className="w-px h-5 bg-[var(--border-subtle)] mx-1" aria-hidden="true" />

        <ToolbarBtn
          label="Insert link"
          active={editor.isActive('link')}
          onClick={() => {
            setLinkUrl(editor.getAttributes('link').href || '');
            setLinkPromptOpen((v) => !v);
          }}
        >
          <Link2 className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          label="Insert image"
          onClick={() => imageInputRef.current?.click()}
        >
          <ImagePlus className="w-4 h-4" />
        </ToolbarBtn>
        {onAttachFile && (
          <ToolbarBtn
            label="Attach file"
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip className="w-4 h-4" />
          </ToolbarBtn>
        )}
        <ToolbarBtn
          label="Insert table"
          active={editor.isActive('table')}
          onClick={() => {
            if (editor.isActive('table')) {
              editor.chain().focus().deleteTable().run();
            } else {
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
            }
          }}
        >
          <TableIcon className="w-4 h-4" />
        </ToolbarBtn>

        <div className="ml-auto flex items-center gap-2 pl-2">
          {onToggleFocusMode && (
            <ToolbarBtn
              label={focusMode ? 'Exit focus writing mode' : 'Enter focus writing mode'}
              active={focusMode}
              onClick={onToggleFocusMode}
            >
              {focusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </ToolbarBtn>
          )}
        </div>
      </div>

      {/* Inline link input drawer */}
      {linkPromptOpen && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-interactive)]">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            aria-label="Link URL"
            className="flex-1 min-w-[180px] text-xs px-2.5 py-1.5 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-medium)] text-[var(--text-primary)]"
          />
          <button
            type="button"
            onClick={applyLink}
            className="text-xs px-3 py-1.5 rounded-[var(--radius-xs)] bg-[var(--accent)] text-[var(--accent-contrast)] font-medium cursor-pointer"
          >
            Apply Link
          </button>
          <button
            type="button"
            onClick={() => setLinkPromptOpen(false)}
            className="text-xs px-2.5 py-1.5 text-[var(--text-secondary)] cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Hidden inputs supporting desktop & mobile photo/camera/file selection */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageUpload}
      />
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Writing Canvas */}
      <div
        className={`sovereignty-prose journal-writing-area py-6 max-w-3xl w-full mx-auto ${
          paperStyle === 'ruled'
            ? 'diary-paper-ruled pl-14 pr-5 sm:pl-16 sm:pr-8'
            : paperStyle === 'ivory'
              ? 'diary-paper-ivory px-4 sm:px-8'
              : 'diary-paper-night px-4 sm:px-8'
        }`}
      >
        <EditorContent editor={editor} />
      </div>

      {/* Footer status */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 text-[11px] text-[var(--text-muted)]">
        <div className="flex items-center gap-3">
          {typeof wordCount === 'number' && <span>{wordCount} words</span>}
          {typeof readingTimeMinutes === 'number' && <span>~{readingTimeMinutes} min read</span>}
        </div>
        <div role="status" aria-live="polite" className="flex items-center gap-1.5">
          {saveStatus === 'saving' && <span className="text-[var(--accent-strong)]">Saving locally...</span>}
          {saveStatus === 'saved' && <span className="text-[var(--status-success)]">Saved to device</span>}
          {saveStatus === 'error' && (
            <span className="text-[var(--status-danger)]">Save failed — draft preserved</span>
          )}
        </div>
      </div>
    </div>
  );
};
