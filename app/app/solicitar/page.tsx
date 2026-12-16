import SolicitudCodigo from "../SolicitudCodigo";
import { isCardTestEnabled } from "@/lib/card-test";

export const metadata = {
  title: "Solicitar código Honda o Acura",
  description: "Solicita el código de desbloqueo de tu radio Honda o Acura.",
};

export default function SolicitarPage() {
  return <SolicitudCodigo cardTestEnabled={isCardTestEnabled()} />;
}
