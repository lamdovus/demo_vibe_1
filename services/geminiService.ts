
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { GradingResult } from "../types";

export interface GradeExamParams {
  answerKeyText?: string;
  answerKeyPdf?: string;
  studentText?: string;
  studentImage?: string;
  studentPdf?: string;
}

export async function gradeExam(params: GradeExamParams): Promise<GradingResult> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `
    BẠN LÀ MỘT GIÁO VIÊN TIẾNG ANH TẠI VUS (Hệ thống Anh văn Hội Việt Mỹ).
    NHIỆM VỤ: Chấm điểm bài thi học sinh dựa trên ĐÁP ÁN MẪU được cung cấp (dạng văn bản hoặc file PDF).
    
    YÊU CẦU:
    1. So sánh câu trả lời của học sinh (từ văn bản, ảnh hoặc PDF) với ĐÁP ÁN MẪU.
    2. Tính điểm tổng (thang điểm 100).
    3. Nhận xét ngắn gọn, khích lệ bằng TIẾNG VIỆT theo phong cách giáo viên VUS chuyên nghiệp.
    4. Phân tích điểm 4 kỹ năng (0-100) dựa trên cấu trúc bài thi. Nếu không rõ kỹ năng, hãy ước lượng dựa trên nội dung.
    5. Danh sách corrections: ghi lại câu hỏi, trạng thái (correct/incorrect) và giải thích ngắn gọn bằng Tiếng Việt.
    
    LƯU Ý QUAN TRỌNG: 
    - Nếu có file PDF Answer Key, hãy trích xuất đáp án từ đó.
    - Nếu có file PDF Student Submission, hãy chấm tất cả các trang có trong file.
  `;

  const parts: any[] = [];

  // Add Answer Key
  let keyPart = "ĐÁP ÁN MẪU (KEY): ";
  if (params.answerKeyText) {
    keyPart += `\n"""\n${params.answerKeyText}\n"""`;
    parts.push({ text: keyPart });
  }
  if (params.answerKeyPdf) {
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: params.answerKeyPdf.split(',')[1] || params.answerKeyPdf,
      },
    });
    parts.push({ text: "Vui lòng sử dụng file PDF ở trên làm ĐÁP ÁN MẪU." });
  }

  // Add Student Submission
  let submissionHeader = "\nBÀI LÀM CỦA HỌC SINH:";
  parts.push({ text: submissionHeader });

  if (params.studentText) {
    parts.push({ text: `\n"""\n${params.studentText}\n"""` });
  }
  if (params.studentImage) {
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: params.studentImage.split(',')[1] || params.studentImage,
      },
    });
  }
  if (params.studentPdf) {
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: params.studentPdf.split(',')[1] || params.studentPdf,
      },
    });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: { parts },
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          totalScore: { type: Type.NUMBER },
          overallFeedback: { type: Type.STRING },
          skillBreakdown: {
            type: Type.OBJECT,
            properties: {
              listening: { type: Type.NUMBER },
              reading: { type: Type.NUMBER },
              writing: { type: Type.NUMBER },
              speaking: { type: Type.NUMBER },
            },
            required: ["listening", "reading", "writing", "speaking"]
          },
          corrections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                questionNumber: { type: Type.STRING },
                questionText: { type: Type.STRING },
                studentAnswer: { type: Type.STRING },
                correctAnswer: { type: Type.STRING },
                isCorrect: { type: Type.BOOLEAN },
                explanation: { type: Type.STRING },
              },
              required: ["questionNumber", "isCorrect", "explanation"]
            }
          }
        },
        required: ["totalScore", "overallFeedback", "skillBreakdown", "corrections"]
      }
    },
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  
  return JSON.parse(text) as GradingResult;
}
