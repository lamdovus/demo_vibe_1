
import React, { useState } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { gradeExam } from './services/geminiService';
import { GradingResult } from './types';

const VUS_RED = "#ED1C24";
const VUS_BLUE = "#0054A6";

type ViewMode = 'config' | 'grading';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ViewMode>('config');
  
  // State for Answer Key (Saved across session)
  const [answerKey, setAnswerKey] = useState('');
  const [answerKeyPdf, setAnswerKeyPdf] = useState<{name: string, data: string} | null>(null);
  
  // State for Student Submission
  const [studentText, setStudentText] = useState('');
  const [studentImage, setStudentImage] = useState<string | null>(null);
  const [studentPdf, setStudentPdf] = useState<{name: string, data: string} | null>(null);

  const [isGrading, setIsGrading] = useState(false);
  const [result, setResult] = useState<GradingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isKeySet = answerKey.trim() !== '' || answerKeyPdf !== null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'key-pdf' | 'student-image' | 'student-pdf') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const data = reader.result as string;
        if (type === 'key-pdf') setAnswerKeyPdf({ name: file.name, data });
        if (type === 'student-image') setStudentImage(data);
        if (type === 'student-pdf') setStudentPdf({ name: file.name, data });
      };
      reader.readAsDataURL(file);
    }
  };

  const onGrade = async () => {
    if (!isKeySet) {
      setError("Vui lòng thiết lập Đáp án mẫu trước khi chấm điểm.");
      setActiveTab('config');
      return;
    }
    if (!studentText && !studentImage && !studentPdf) {
      setError("Vui lòng nhập bài làm của học sinh.");
      return;
    }

    setIsGrading(true);
    setError(null);
    try {
      const gradingResult = await gradeExam({
        answerKeyText: answerKey || undefined,
        answerKeyPdf: answerKeyPdf?.data || undefined,
        studentText: studentText || undefined,
        studentImage: studentImage || undefined,
        studentPdf: studentPdf?.data || undefined,
      });
      setResult(gradingResult);
    } catch (err) {
      console.error(err);
      setError("Lỗi khi chấm điểm. Vui lòng kiểm tra lại file bài làm.");
    } finally {
      setIsGrading(false);
    }
  };

  const chartData = result ? [
    { skill: 'Listening', value: result.skillBreakdown.listening },
    { skill: 'Reading', value: result.skillBreakdown.reading },
    { skill: 'Writing', value: result.skillBreakdown.writing },
    { skill: 'Speaking', value: result.skillBreakdown.speaking },
  ] : [];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm border-b-4 border-red-600 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-red-600 text-white font-bold p-2 rounded text-xl italic tracking-tighter">VUS</div>
            <h1 className="text-2xl font-bold text-slate-800">AI Exam Grader</h1>
          </div>
          
          <nav className="flex bg-slate-100 p-1 rounded-lg">
            <button 
              onClick={() => { setActiveTab('config'); setResult(null); }}
              className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'config' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              1. Đáp Án Mẫu
            </button>
            <button 
              onClick={() => setActiveTab('grading')}
              className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'grading' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              2. Chấm Bài Thi
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
        {activeTab === 'config' ? (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-black text-slate-800">QUẢN LÝ ĐÁP ÁN MẪU</h2>
              <p className="text-slate-500">Thiết lập nguồn dữ liệu đối chiếu cho các bài thi</p>
            </div>

            <section className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200 space-y-6">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-slate-700 uppercase tracking-wide">
                  Nội dung đáp án (Text)
                </label>
                {answerKey && (
                   <span className="text-green-600 text-xs font-bold flex items-center gap-1">
                     <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"></path></svg>
                     Đã nhập text
                   </span>
                )}
              </div>
              <textarea
                className="w-full h-48 p-4 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none text-sm font-mono bg-slate-50"
                placeholder="Dán nội dung đáp án mẫu tại đây (ví dụ: 1.A, 2.C, 3.B...)"
                value={answerKey}
                onChange={(e) => setAnswerKey(e.target.value)}
              />

              <div className="relative border-2 border-dashed border-slate-200 rounded-xl p-8 bg-slate-50 hover:bg-slate-100 transition-colors group">
                <input type="file" accept="application/pdf" onChange={(e) => handleFileUpload(e, 'key-pdf')} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
                  </div>
                  <div className="font-bold text-slate-700">{answerKeyPdf ? answerKeyPdf.name : "Hoặc Tải lên file PDF Đáp án mẫu"}</div>
                  <p className="text-xs text-slate-400">Hệ thống sẽ tự động đọc dữ liệu từ file PDF</p>
                </div>
              </div>

              {answerKeyPdf && (
                <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-100 rounded-lg">
                  <div className="flex items-center gap-2 text-blue-700 font-medium text-sm">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"></path></svg>
                    {answerKeyPdf.name}
                  </div>
                  <button onClick={() => setAnswerKeyPdf(null)} className="text-red-500 hover:bg-red-50 p-1 rounded transition-colors">
                    Gỡ bỏ
                  </button>
                </div>
              )}

              <button 
                onClick={() => setActiveTab('grading')}
                className="w-full py-4 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg flex items-center justify-center gap-2"
              >
                Tiếp tục: Chấm bài thi
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path></svg>
              </button>
            </section>
          </div>
        ) : !result ? (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-black text-slate-800 uppercase">BẮT ĐẦU CHẤM ĐIỂM</h2>
                <p className="text-slate-500">Tải lên bài làm của học sinh để AI phân tích</p>
              </div>
              <div className={`px-4 py-2 rounded-full text-xs font-black border flex items-center gap-2 ${isKeySet ? 'bg-green-50 border-green-200 text-green-700' : 'bg-amber-50 border-amber-200 text-amber-700'}`}>
                <div className={`w-2 h-2 rounded-full ${isKeySet ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}`}></div>
                {isKeySet ? 'ĐÃ CÓ ĐÁP ÁN MẪU' : 'CHƯA CÓ ĐÁP ÁN'}
              </div>
            </div>

            <section className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Method 1: Text */}
                <div className="space-y-3">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Cách 1: Văn bản</label>
                  <textarea
                    className="w-full h-40 p-4 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none transition-all resize-none text-sm bg-slate-50"
                    placeholder="Nhập nội dung bài làm..."
                    value={studentText}
                    onChange={(e) => setStudentText(e.target.value)}
                  />
                </div>

                {/* Method 2: Photo */}
                <div className="space-y-3">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Cách 2: Hình ảnh</label>
                  <div className="relative h-40 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors group overflow-hidden">
                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'student-image')} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    {studentImage ? (
                      <img src={studentImage} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center p-4">
                        <svg className="w-8 h-8 mx-auto mb-2 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path></svg>
                        <p className="text-[10px] font-bold text-slate-400">CHỤP ẢNH BÀI LÀM</p>
                      </div>
                    )}
                    {studentImage && (
                       <button onClick={(e) => {e.stopPropagation(); setStudentImage(null);}} className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-full shadow-lg">
                         <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"></path></svg>
                       </button>
                    )}
                  </div>
                </div>

                {/* Method 3: PDF */}
                <div className="space-y-3">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Cách 3: File PDF</label>
                  <div className="relative h-40 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors group">
                    <input type="file" accept="application/pdf" onChange={(e) => handleFileUpload(e, 'student-pdf')} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    <div className="text-center p-4">
                      <svg className="w-8 h-8 mx-auto mb-2 text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Tải file Scan (PDF)</p>
                      {studentPdf && <p className="text-blue-600 mt-2 font-bold truncate max-w-[120px] text-[10px]">{studentPdf.name}</p>}
                    </div>
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"></path></svg>
                  {error}
                </div>
              )}

              <button
                onClick={onGrade}
                disabled={isGrading || !isKeySet}
                className="w-full py-5 bg-red-600 hover:bg-red-700 text-white font-black rounded-2xl shadow-xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-xl flex items-center justify-center gap-4 uppercase tracking-wider"
              >
                {isGrading ? (
                  <>
                    <svg className="animate-spin h-7 w-7 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    Đang xử lý dữ liệu...
                  </>
                ) : (
                  <>Chấm Điểm Với AI</>
                )}
              </button>
            </section>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Results Display (Giữ nguyên cấu trúc đã tối ưu trước đó) */}
            <div className="flex flex-col md:flex-row gap-6 items-start md:items-stretch">
              <div className="flex-1 bg-white p-8 rounded-3xl shadow-xl border-t-8 border-blue-600 flex flex-col justify-between">
                <div>
                  <h2 className="text-3xl font-black text-slate-800 mb-2 uppercase tracking-tight">KẾT QUẢ BÀI THI</h2>
                  <p className="text-slate-500 font-medium italic">"{result.overallFeedback}"</p>
                </div>
                <div className="mt-8 flex items-end gap-2">
                  <span className="text-7xl font-black text-blue-600 leading-none">{result.totalScore}</span>
                  <span className="text-2xl font-bold text-slate-400 pb-1">/ 100</span>
                </div>
              </div>
              
              <div className="w-full md:w-80 bg-white p-6 rounded-3xl shadow-xl flex items-center justify-center">
                <div className="w-full h-64">
                   <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="skill" tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar name="Student" dataKey="value" stroke={VUS_BLUE} fill={VUS_BLUE} fillOpacity={0.6} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-100">
               <h3 className="text-lg font-bold text-slate-700 mb-6 flex items-center gap-2 uppercase tracking-wide">Phân Tích Kỹ Năng</h3>
               <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical">
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis dataKey="skill" type="category" axisLine={false} tickLine={false} width={80} />
                    <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="value" radius={[0, 10, 10, 0]} barSize={32}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? VUS_BLUE : VUS_RED} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-slate-100">
              <div className="bg-slate-50 px-8 py-4 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-slate-700 uppercase tracking-wide">Chi tiết câu trả lời</h3>
                <span className="bg-blue-600 text-white text-[10px] px-3 py-1 rounded-full font-black uppercase">{result.corrections.length} Câu hỏi</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 text-[10px] uppercase tracking-widest font-black">
                      <th className="px-8 py-4">STT</th>
                      <th className="px-4 py-4">Bài Làm</th>
                      <th className="px-4 py-4">Đáp Án</th>
                      <th className="px-4 py-4">Trạng Thái</th>
                      <th className="px-8 py-4">Nhận Xét</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.corrections.map((corr, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-8 py-4 font-mono font-bold text-slate-400 text-sm">#{corr.questionNumber}</td>
                        <td className="px-4 py-4 text-slate-700 font-semibold">{corr.studentAnswer || "-"}</td>
                        <td className="px-4 py-4 text-green-600 font-black">{corr.correctAnswer}</td>
                        <td className="px-4 py-4">
                          {corr.isCorrect ? (
                            <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-[10px] font-black uppercase">Đúng</span>
                          ) : (
                            <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-[10px] font-black uppercase">Sai</span>
                          )}
                        </td>
                        <td className="px-8 py-4 text-xs text-slate-500 italic max-w-xs">{corr.explanation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-center gap-4">
              <button 
                onClick={() => {
                  setResult(null);
                  setStudentText('');
                  setStudentImage(null);
                  setStudentPdf(null);
                }}
                className="px-10 py-4 bg-slate-800 text-white rounded-2xl font-black hover:bg-slate-900 transition-all flex items-center gap-3 uppercase tracking-widest text-sm shadow-xl"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                Chấm bài tiếp theo
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="py-8 text-center text-slate-400 text-[10px] uppercase tracking-widest border-t border-slate-100">
        <p>© 2024 VUS Exam Grader AI System • Professional Teacher Tool</p>
      </footer>
    </div>
  );
};

export default App;
