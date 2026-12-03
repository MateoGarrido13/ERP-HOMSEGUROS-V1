import { descripcionCliente, type ClienteResumen } from "../../lib/cotizar/clientes";
import { BrandButton } from "../ui/brand-button";

interface AvisoDocumentoProps {
  cliente: ClienteResumen;
  // «DNI 30123456», con el documento tal como lo guarda la base.
  documento: string;
  // Asociando el cliente: «Usar» espera; «Corregir» sigue activo y cancela.
  ocupado?: boolean;
  onUsar: () => void;
  onCorregir: () => void;
}

// «Ya tenés un cliente con este documento» (CA-15, RN-7). Figma 123:715 / 123:1397.
export function AvisoDocumento({ cliente, documento, ocupado, onUsar, onCorregir }: AvisoDocumentoProps) {
  const detalle = [documento, descripcionCliente(cliente)].filter(Boolean).join(" · ");
  return (
    <>
      <div
        role="status"
        className="flex w-full flex-col gap-1 rounded-lg border border-info-border bg-info-bg p-3 text-[13px] leading-[18px]"
      >
        <p className="font-medium text-info-fg">Ya tenés un cliente con este documento</p>
        <p className="text-slate">Podés usar ese cliente para esta cotización.</p>
      </div>
      <div className="flex w-full flex-col gap-2 rounded-xl border border-line bg-white p-4">
        <p className="text-[13px] font-medium leading-[18px] text-title">{cliente.nombre}</p>
        <p className="text-xs leading-4 text-hint">{detalle}</p>
      </div>
      <div className="flex w-full flex-col gap-2 lg:flex-row">
        <BrandButton className="h-9 text-[13px] lg:w-auto lg:px-4" onClick={onUsar} disabled={ocupado}>
          Usar este cliente
        </BrandButton>
        <BrandButton variant="secondary" className="h-9 text-[13px] lg:w-auto lg:px-4" onClick={onCorregir}>
          Corregir documento
        </BrandButton>
      </div>
    </>
  );
}
