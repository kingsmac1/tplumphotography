-- Wedding bookings from the website are now enquiries: one form, no package or price. The studio arranges a
-- consultation, then sets the package and price on the booking from the dashboard. This adds the client email.
insert into public.email_templates (key, subject, body) values
('wedding_request', 'We received your wedding enquiry', $t$<p>Hi {{client_name}},</p>
<p>Thank you for thinking of Tplum Photography for your wedding! We have your details:</p>
{{summary}}
<p>We'll be in touch shortly to arrange a consultation, where we'll get to know you both and talk through the coverage that suits your day.</p>
<p>If you have questions in the meantime, just reply to this email.</p>
<p>Warm regards,<br/>Tplum Photography</p>$t$)
on conflict (key) do nothing;
