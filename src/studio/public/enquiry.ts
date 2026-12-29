export type StudioEnquiryValues = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

export type StudioEnquiryErrors = Partial<Record<keyof StudioEnquiryValues, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateStudioEnquiry(values: StudioEnquiryValues): StudioEnquiryErrors {
  const errors: StudioEnquiryErrors = {};
  if (!values.name.trim()) errors.name = "Please enter your name.";
  if (!values.email.trim()) errors.email = "Please enter your email address.";
  else if (!EMAIL.test(values.email.trim())) errors.email = "Enter a valid email address.";
  if (!values.message.trim()) errors.message = "Please write a short message.";
  return errors;
}

export function buildStudioEnquiry(businessId: number, values: StudioEnquiryValues) {
  const message = values.message.trim();
  const subject = values.subject.trim();
  return {
    business_id: businessId,
    name: values.name.trim(),
    email: values.email.trim(),
    phone: null,
    message: subject ? `${subject}\n\n${message}` : message,
  };
}
