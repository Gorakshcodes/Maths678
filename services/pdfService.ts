
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { QuestionData } from '../types';

const addHeader = (doc: jsPDF, lesson: string) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('Maths678 Quiz', 15, 10);
  doc.text(lesson, pageWidth - 15, 10, { align: 'right' });
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.line(15, 12, pageWidth - 15, 12);
};

const addFooter = (doc: jsPDF) => {
    const pageCount = doc.internal.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139); // slate-500

    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
    }
};

export const generateQuizPdf = (quizData: QuestionData[], lesson: string, difficulty: string, questionType: string) => {
  try {
    const doc = new jsPDF();
    const margin = 15;
    const topMargin = 20; // For content, below header
    const bottomMargin = 20; // For content, above footer
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const usableWidth = pageWidth - margin * 2;
    let yPos = topMargin;

    // --- Add Header on first page ---
    addHeader(doc, lesson);
    
    // --- Title ---
    yPos += 5;
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text("Maths678 Practice Quiz", pageWidth / 2, yPos, { align: 'center' });
    yPos += 10;
    doc.setFontSize(12);
    doc.setTextColor(71, 85, 105); // slate-500
    doc.text(`Lesson: ${lesson} | Difficulty: ${difficulty} | Type: ${questionType}`, pageWidth / 2, yPos, { align: 'center' });
    yPos += 20;

    // --- Questions Section ---
    quizData.forEach((item, index) => {
      doc.setFontSize(12);
      
      const questionNumber = `Question ${index + 1}:`;
      const questionBody = item.question;
      
      const splitQuestionBody = doc.splitTextToSize(questionBody, usableWidth);
      const questionBodyHeight = doc.getTextDimensions(splitQuestionBody).h;
      
      let optionsHeight = 0;
      let splitOptions: string[] = [];
      if (item.options && item.options.length > 0) {
        const optionsText = item.options.join('\n');
        splitOptions = doc.splitTextToSize(optionsText, usableWidth - 5);
        optionsHeight = doc.getTextDimensions(splitOptions).h + 4;
      }
      
      const questionNumberHeight = doc.getTextDimensions(questionNumber).h;
      const blockHeight = questionNumberHeight + questionBodyHeight + optionsHeight + 15;

      if (yPos + blockHeight > pageHeight - bottomMargin) {
        doc.addPage();
        addHeader(doc, lesson);
        yPos = topMargin + 5;
      }
      
      // Draw Question Number (bold)
      doc.setFont(undefined, 'bold');
      doc.setTextColor(51, 65, 85); // slate-600
      doc.text(questionNumber, margin, yPos);
      yPos += questionNumberHeight;
      
      // Draw Question Body
      doc.setFont(undefined, 'normal');
      doc.setTextColor(30, 41, 59); // slate-700
      doc.text(splitQuestionBody, margin, yPos);
      yPos += questionBodyHeight + 4;

      // Draw Options
      if (splitOptions.length > 0) {
        doc.setFontSize(11);
        doc.setTextColor(71, 85, 105); // slate-500
        doc.text(splitOptions, margin + 5, yPos);
        yPos += optionsHeight;
      }
      
      yPos += 12; // Padding after each question
    });

    // --- Answer Key Page ---
    const tableBody = quizData.map((item, index) => {
      let answerText = item.answer;
      if (item.options && item.options.length > 0) {
         const correctOption = item.options.find(opt => opt.startsWith(item.answer.charAt(0)));
         answerText = correctOption ? correctOption : `'${item.answer}' not found.`;
      }
      return [ index + 1, answerText, item.solution ];
    });

    autoTable(doc, {
      head: [['#', 'Answer', 'Solution']],
      body: tableBody,
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59] }, // slate-800
      styles: { cellPadding: 2, fontSize: 10, valign: 'middle' },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 40 },
        2: { cellWidth: 'auto' },
      },
      didDrawPage: (data) => {
        addHeader(doc, lesson);
        doc.setFontSize(18);
        doc.setTextColor(15, 23, 42); // slate-900
        doc.text("Answer Key & Solutions", margin, topMargin + 5);
        data.settings.startY = topMargin + 15;
      },
      margin: { top: topMargin + 10 }
    });
    
    // --- Add Footers to all pages ---
    addFooter(doc);

    doc.save(`Maths678_Quiz_${lesson.replace(' ', '_')}_${difficulty}.pdf`);
  } catch(e) {
      console.error("Failed to generate PDF:", e);
      alert("Sorry, there was an error generating the PDF. Please try again.");
  }
};
