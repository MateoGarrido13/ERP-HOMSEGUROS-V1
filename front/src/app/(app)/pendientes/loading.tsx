import { SectionSkeleton } from "../../../components/pendientes/section-skeleton";

export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-6 lg:mx-0 lg:max-w-none lg:p-8">
      {/* Sin título visible (Figma): en mobile lo reemplaza la barra superior y en escritorio
          el texto de sección. Se conserva como H1 para lectores de pantalla. */}
      <h1 className="sr-only">Pendientes</h1>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        <SectionSkeleton etiqueta="avisos" />
        <SectionSkeleton etiqueta="leads" />
      </div>
    </main>
  );
}
