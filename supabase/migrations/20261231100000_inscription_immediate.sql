-- Un compte est obligatoire pour acheter : chaque commande a déjà son client.
-- L'adresse n'est plus vérifiée avant l'achat : la connaître ne doit donc plus
-- suffire pour récupérer d'anciens achats.
drop function public.claim_orders();
drop index public.orders_guest_email_idx;
