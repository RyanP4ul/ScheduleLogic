-- CreateTable
CREATE TABLE "SystemSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "institutionName" TEXT NOT NULL DEFAULT 'STI College Balagtas',
    "shortName" TEXT NOT NULL DEFAULT 'STI Balagtas',
    "address" TEXT NOT NULL DEFAULT 'Borol 1st, Balagtas, Bulacan',
    "email" TEXT NOT NULL DEFAULT 'info.balagtas@sti.edu',
    "phone" TEXT NOT NULL DEFAULT '(044) 761-2681',
    "enableAI" BOOLEAN NOT NULL DEFAULT true,
    "autoBackup" BOOLEAN NOT NULL DEFAULT true,
    "maintenanceMode" BOOLEAN NOT NULL DEFAULT false,
    "dateFormat" TEXT NOT NULL DEFAULT 'MMMM DD, YYYY',
    "timeFormat" TEXT NOT NULL DEFAULT '12-hour',
    "itemsPerPage" INTEGER NOT NULL DEFAULT 25,
    "sessionTimeout" INTEGER NOT NULL DEFAULT 60,
    "themeColor" TEXT NOT NULL DEFAULT '#2563eb',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemSettings_pkey" PRIMARY KEY ("id")
);
