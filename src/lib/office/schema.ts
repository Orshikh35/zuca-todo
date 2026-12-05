import { z } from "zod";

/** Агент бүрийн өдрийн тайлангийн бүтэц (structured output) */
export const OfficeReportSchema = z.object({
  summary: z.string().describe("2-3 өгүүлбэр: өнөөдрийн гол дүгнэлт, монголоор"),
  findings: z
    .array(
      z.object({
        title: z.string().describe("Богино гарчиг"),
        detail: z.string().describe("Тоо, нэр бүхий 1-2 өгүүлбэр. Зөвхөн өгөгдөлд байгаа баримт"),
        level: z.enum(["info", "warn", "risk"]),
      }),
    )
    .describe("Ажиглалт (2-6), хамгийн чухлаас нь эхэлж"),
  metrics: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .describe("Гол 2-5 тоо, жишээ нь {label:'Дүүргэлт (30 хоног)', value:'42%'}"),
  proposals: z
    .array(
      z.object({
        title: z.string().describe("Ажлын нэр: богино, үйл үгээр төгссөн"),
        description: z.string().describe("Яагаад, юу хийх — өгөгдлөөс авсан тоотой"),
        priority: z.enum(["urgent", "high", "medium", "low"]),
        assignee_id: z.string().describe("people жагсаалтын id эсвэл хоосон"),
        camp_id: z.string().describe("camps жагсаалтын id эсвэл хоосон"),
        due_in_days: z.number().int().describe("Хэдэн хоногийн дотор (0-30)"),
      }),
    )
    .describe("Ажлын санал (0-3). Админ батласны дараа л ажил болно. Байгаа нээлттэй ажилтай давхардуулахгүй"),
});

export type OfficeReportOut = z.infer<typeof OfficeReportSchema>;
