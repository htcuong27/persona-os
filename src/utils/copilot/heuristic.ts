import type {
  CopilotActivitySuggestion,
  CopilotGeneratedShot,
  CopilotSuggestionKind,
} from '../../types/models';
import { getTodayDateString } from '../format';
import { createId } from '../id';
import {
  collectRecentContinuityNotes,
  type CopilotContextInput,
  type CopilotGenerateResult,
} from './types';

export function buildOfflineHeuristicSuggestions(
  kind: CopilotSuggestionKind,
  promptInput: string,
  ctx: CopilotContextInput,
): CopilotGenerateResult {
  const { persona, vaultItems, storyArcs, continuityEntries, activities, selectedDate, language } =
    ctx;
  const isVi = language === 'vi';
  const targetDate = selectedDate || getTodayDateString();
  const activeArc = storyArcs.find((a) => a.status === 'active') ?? storyArcs[0];
  const wardrobe = vaultItems.find((v) => v.type === 'wardrobe');
  const location = vaultItems.find((v) => v.type === 'location');
  const prop = vaultItems.find((v) => v.type === 'prop');
  const supporting = vaultItems.find((v) => v.type === 'supporting-cast');
  const recentNotes = collectRecentContinuityNotes(activities, continuityEntries);
  const memoryCue =
    recentNotes[0] ??
    (isVi
      ? `Giữ đúng phong cách ${persona.identity.filmingStyle || 'vlog đời sống 9:16'} và tính cách ${persona.identity.personality || 'gần gũi'}.`
      : `Stay consistent with ${persona.identity.filmingStyle || '9:16 lifestyle vlog'} and ${persona.identity.personality || 'warm authentic tone'}.`);

  const defaultVaultIds = [wardrobe?.id, location?.id, prop?.id].filter((id): id is string =>
    Boolean(id),
  );
  const focusTopic = promptInput.trim();
  const catchphrase = persona.identity.catchphrases.trim();

  const makeShots = (topicTitle: string, slot: string): CopilotGeneratedShot[] => [
    {
      role: 'hook',
      title: isVi ? 'Mở đầu 3s giữ chân' : '3s Pattern-Interrupt Hook',
      durationSec: 3,
      cameraAngle: 'close-up',
      cameraMotion: 'handheld',
      lighting: slot < '12:00' ? 'natural-daylight' : 'golden-hour',
      action: `${persona.name} looks directly into the vertical 9:16 lens${location ? ` at ${location.name}` : ''}, reacting naturally to "${topicTitle}"${prop ? ` while holding ${prop.name}` : ''}.`,
      audioDialogue: isVi
        ? `${catchphrase ? `${catchphrase} — ` : ''}Mọi người không tin nổi chuyện xảy ra lúc ${slot} đâu: ${topicTitle}!`
        : `${catchphrase ? `${catchphrase} — ` : ''}You will not believe what happened at ${slot}: ${topicTitle}!`,
    },
    {
      role: 'body',
      title: isVi ? 'Diễn biến chính & bối cảnh' : 'Core Moment & World Context',
      durationSec: 5,
      cameraAngle: 'medium-shot',
      cameraMotion: 'tracking',
      lighting: slot < '17:00' ? 'natural-daylight' : 'candlelight-warm',
      action: `${persona.name}${wardrobe ? ` wearing ${wardrobe.name}` : ''} walks through the scene${supporting ? ` with ${supporting.name}` : ''}, showing authentic lifestyle details tied to "${topicTitle}".`,
      audioDialogue: isVi
        ? `Tiếp nối mạch chuyện gần đây (${activeArc ? activeArc.title : persona.niche || 'đời sống hàng ngày'}), hôm nay mình quyết định thử cách này.`
        : `Continuing our recent thread (${activeArc ? activeArc.title : persona.niche || 'daily life'}), today I decided to try this approach.`,
    },
    {
      role: 'twist',
      title: isVi ? 'Điểm nhấn / Twist bất ngờ' : 'Unexpected Detail / Twist',
      durationSec: 4,
      cameraAngle: 'pov',
      cameraMotion: 'zoom-in',
      lighting: 'soft-overcast',
      action: `Quick POV close-up revealing the key detail or reaction${prop ? ` featuring ${prop.name}` : ''}, matching ${persona.identity.filmingStyle || 'authentic handheld vlog style'}.`,
      audioDialogue: isVi
        ? `Và đây mới là chi tiết khiến mình bất ngờ nhất — nhớ giữ lại để tập sau mình cập nhật tiếp nhé!`
        : `And here is the exact detail that surprised me most — remember this for the next episode!`,
    },
    {
      role: 'cta',
      title: isVi ? 'Kết mở & Kêu gọi tương tác' : 'Open Loop & Comment CTA',
      durationSec: 3,
      cameraAngle: 'eye-level',
      cameraMotion: 'static',
      lighting: 'golden-hour',
      action: `${persona.name} smiles warmly to the camera, leaving an open cliffhanger for the next episode.`,
      audioDialogue: isVi
        ? `Bạn chọn phương án nào? Comment bên dưới để tập tối nay mình làm theo ý mọi người nha!`
        : `Which option would you pick? Drop a comment below and I will follow your vote in tonight's episode!`,
    },
  ];

  if (kind === 'daily-plan') {
    const slots = [
      {
        timeSlot: '08:00',
        title:
          focusTopic ||
          (isVi
            ? `Sáng cùng ${persona.name}: Mở màn ${activeArc ? activeArc.title : 'ngày mới'}`
            : `Morning with ${persona.name}: Starting ${activeArc ? activeArc.title : 'the day'}`),
        summary: isVi
          ? `Vlog sáng nhẹ nhàng giữ đúng continuity từ ký ức gần nhất.`
          : `Authentic morning routine keeping continuity with recent memory.`,
      },
      {
        timeSlot: '13:00',
        title: isVi
          ? `Giữa ngày${location ? ` tại ${location.name}` : ''}: ${focusTopic || 'Thử thách nhỏ'}`
          : `Midday${location ? ` at ${location.name}` : ''}: ${focusTopic || 'Mini challenge'}`,
        summary: isVi
          ? `Đẩy cao trào tuyến chuyện${activeArc ? ` "${activeArc.title}"` : ''}${prop ? ` kết hợp ${prop.name}` : ''}.`
          : `Advance the story arc${activeArc ? ` "${activeArc.title}"` : ''}${prop ? ` featuring ${prop.name}` : ''}.`,
      },
      {
        timeSlot: '19:30',
        title: isVi
          ? `Tối tổng kết & hé lộ tập ngày mai`
          : `Evening recap & tomorrow's cliffhanger`,
        summary: isVi
          ? `Tạo câu hỏi mở kéo tương tác bình luận và dẫn sang tập hôm sau.`
          : `Create an engaging open loop driving comments into tomorrow's episode.`,
      },
    ];

    const suggestions: CopilotActivitySuggestion[] = slots.map((slot) => ({
      id: createId('sug'),
      date: targetDate,
      timeSlot: slot.timeSlot,
      title: slot.title,
      summary: slot.summary,
      storyArcId: activeArc?.id,
      attachedVaultItemIds: defaultVaultIds,
      continuityNote: isVi
        ? `Tiếp nối: ${memoryCue.slice(0, 120)}`
        : `Continuity: ${memoryCue.slice(0, 120)}`,
      shots: makeShots(slot.title, slot.timeSlot),
      hook: isVi
        ? `Khung giờ ${slot.timeSlot} của ${persona.name}: ${slot.title}`
        : `${slot.timeSlot} with ${persona.name}: ${slot.title}`,
      caption: isVi
        ? `${slot.summary} ${activeArc ? `Tuyến chuyện: ${activeArc.title}.` : ''} Mọi người nghĩ sao?`
        : `${slot.summary} ${activeArc ? `Story Arc: ${activeArc.title}.` : ''} What do you think?`,
      hashtags: `#${persona.name.replace(/\s+/g, '')} #AIInfluencer #DailyVlog #ShortForm916`,
    }));

    return {
      summary: isVi
        ? `Đã tạo lịch sinh hoạt 3 khung giờ (08:00 · 13:00 · 19:30) cho ${persona.name} dựa trên Identity DNA, ${storyArcs.length} Story Arc và ${recentNotes.length} ghi chú ký ức.`
        : `Generated a 3-slot daily plan (08:00 · 13:00 · 19:30) for ${persona.name} using Identity DNA, ${storyArcs.length} Story Arcs, and ${recentNotes.length} continuity notes.`,
      suggestions,
    };
  }

  const singleTitle =
    focusTopic ||
    (kind === 'content-pack'
      ? isVi
        ? `Content Pack: ${activeArc ? activeArc.title : `Một ngày cùng ${persona.name}`}`
        : `Content Pack: ${activeArc ? activeArc.title : `A day with ${persona.name}`}`
      : isVi
        ? `Tập mới: ${activeArc ? activeArc.title : `Khoảnh khắc đời sống của ${persona.name}`}`
        : `New Episode: ${activeArc ? activeArc.title : `${persona.name}'s Lifestyle Moment`}`);

  const suggestion: CopilotActivitySuggestion = {
    id: createId('sug'),
    date: targetDate,
    timeSlot: '18:30',
    title: singleTitle,
    summary: isVi
      ? `Kịch bản 4 shot 9:16 (15s) bám sát ngoại hình, giọng nói và ký ức gần nhất của ${persona.name}.`
      : `4-shot 9:16 script (15s) aligned with ${persona.name}'s identity DNA and recent continuity.`,
    storyArcId: activeArc?.id,
    attachedVaultItemIds: defaultVaultIds,
    continuityNote: isVi
      ? `Ghi nhớ cho tập sau: Đã nhắc tới "${singleTitle}"${prop ? ` với ${prop.name}` : ''}.`
      : `Remember for next episode: Referenced "${singleTitle}"${prop ? ` with ${prop.name}` : ''}.`,
    shots: makeShots(singleTitle, '18:30'),
    hook: isVi
      ? `3 giây đầu không thể bỏ qua: ${singleTitle}`
      : `Unmissable 3-second hook: ${singleTitle}`,
    caption: isVi
      ? `${singleTitle} — ${memoryCue.slice(0, 140)} Comment bên dưới để chọn diễn biến tập tiếp theo!`
      : `${singleTitle} — ${memoryCue.slice(0, 140)} Comment below to vote on the next episode!`,
    hashtags: `#${persona.name.replace(/\s+/g, '')} #StoryArc #Shorts #Reels #TikTok`,
  };

  return {
    summary: isVi
      ? `Đã biên soạn kịch bản 4 shot 9:16 & Content Pack đa kênh cho "${singleTitle}" (chế độ Offline Heuristic).`
      : `Drafted a 4-shot 9:16 script & multi-channel Content Pack for "${singleTitle}" (Offline Heuristic mode).`,
    suggestions: [suggestion],
  };
}
