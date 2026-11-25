import { ValidationError } from '@nestjs/common';

/** Nombre en español de cada campo, para los mensajes de error. */
const LABELS: Record<string, string> = {
  fullName: 'El nombre', name: 'El nombre', document: 'El documento', phone: 'El teléfono',
  email: 'El correo', address: 'La dirección', plate: 'La placa', brand: 'La marca',
  color: 'El color', type: 'El tipo', vehicleType: 'El tipo de vehículo', price: 'El precio',
  startDate: 'La fecha de inicio', endDate: 'La fecha de fin', company: 'La empresa',
  password: 'La contraseña', currentPassword: 'La contraseña actual', newPassword: 'La contraseña nueva',
  role: 'El rol', status: 'El estado', tenantId: 'El negocio', clientId: 'El cliente',
  vehicleId: 'El vehículo', contactEmail: 'El correo de contacto', contactPhone: 'El teléfono de contacto',
  detectedAt: 'La hora de detección', autoRenew: 'La renovación automática',
};

const label = (property: string) =>
  LABELS[property] ?? (/carro|moto|dia|hora|fraccion|mensualidad/i.test(property) ? 'La tarifa' : `El campo ${property}`);

/** Mensaje en español para las reglas que no traen uno propio. */
function spanish(property: string, key: string, original: string): string {
  const l = label(property);
  const n = original.match(/(-?\d+(?:\.\d+)?)/g) ?? [];
  switch (key) {
    case 'isNotEmpty': return `${l} es obligatorio`;
    case 'isString': return `${l} debe ser texto`;
    case 'isInt': return `${l} debe ser un número entero`;
    case 'isNumber': return `${l} debe ser un número`;
    case 'isBoolean': return `${l} debe ser sí o no`;
    case 'min': return `${l} no puede ser menor que ${n[0] ?? 0}`;
    case 'max': return `${l} no puede ser mayor que ${n[0]}`;
    case 'isEmail': return `${l} no es válido`;
    case 'isEnum':
    case 'isIn': return `${l} no es una opción válida`;
    case 'isDateString':
    case 'isIso8601': return `${l} debe ser una fecha válida`;
    case 'maxLength': return `${l} puede tener máximo ${n[0]} caracteres`;
    case 'minLength': return `${l} debe tener al menos ${n[0]} caracteres`;
    case 'isLength': return n.length >= 2 ? `${l} debe tener entre ${n[0]} y ${n[1]} caracteres` : `${l} tiene un largo no válido`;
    case 'matches': return `${l} tiene un formato no válido`;
    case 'whitelistValidation': return `El campo ${property} no está permitido`;
    default: return `${l} no es válido`;
  }
}

/** Los mensajes por defecto de class-validator vienen en inglés ("x must be ..."). */
const isDefaultEnglish = (property: string, message: string) =>
  message.startsWith(`${property} must`) || message.startsWith(`${property} should`) ||
  message.startsWith('each value in') || / must be | must match | should not be /.test(message);

/** Un solo mensaje por campo, en español; si falta el dato, gana "es obligatorio". */
export function validationMessages(errors: ValidationError[]): string[] {
  return errors.flatMap((e) => {
    const c = e.constraints ?? {};
    const key = c.isNotEmpty ? 'isNotEmpty' : Object.keys(c)[0];
    if (!key) return validationMessages(e.children ?? []);
    const message = c[key];
    return [isDefaultEnglish(e.property, message) ? spanish(e.property, key, message) : message];
  });
}
