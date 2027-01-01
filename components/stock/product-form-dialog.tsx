"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Pencil, Plus } from "lucide-react"
import { toast } from "sonner"

import { SaveButton } from "@/components/shared/save-button"
import { NumberInput } from "@/components/shared/number-input"
import { ProductImageField, type ImageChange } from "@/components/stock/product-image-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { createProduct, updateProduct } from "@/lib/actions/products"
import { productSchema, type ProductValues } from "@/lib/validation/product"
import type { Product } from "@/lib/types/database"

function NumberField({
  control,
  name,
  label,
  max,
}: {
  control: ReturnType<typeof useForm<ProductValues>>["control"]
  name: "landing_cost" | "selling_cost" | "sgst_percent" | "cgst_percent" | "stock_qty"
  label: string
  max?: number
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <NumberInput
              max={max}
              name={field.name}
              ref={field.ref}
              value={field.value}
              onBlur={field.onBlur}
              onValueChange={field.onChange}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function toFormValues(product?: Product): ProductValues {
  return {
    name: product?.name ?? "",
    hsn_code: product?.hsn_code ?? "",
    unit: product?.unit ?? "Nos",
    supplier_name: product?.supplier_name ?? "",
    landing_cost: product?.landing_cost ?? 0,
    selling_cost: product?.selling_cost ?? 0,
    sgst_percent: product?.sgst_percent ?? 9,
    cgst_percent: product?.cgst_percent ?? 9,
    stock_qty: product?.stock_qty ?? 0,
  }
}

export function ProductFormDialog({ product }: { product?: Product }) {
  const [open, setOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const isEdit = !!product

  const form = useForm<ProductValues>({
    resolver: zodResolver(productSchema),
    defaultValues: toFormValues(product),
  })

  const [image, setImage] = useState<ImageChange>(undefined)

  const { isDirty, dirtyFields } = form.formState
  const stockEdited = dirtyFields.stock_qty

  function handleOpenChange(nextOpen: boolean) {
    // Start each edit from the latest saved values, not those from page load.
    if (nextOpen && isEdit) {
      form.reset(toFormValues(product))
      setImage(undefined)
    }
    setOpen(nextOpen)
  }

  async function onSubmit(values: ProductValues) {
    setIsSaving(true)
    const result = isEdit
      ? await updateProduct(product.id, values, !!stockEdited, image)
      : await createProduct(values, image)
    setIsSaving(false)

    if (result.error) {
      toast.error(result.error)
      return
    }

    toast.success(isEdit ? "Product updated" : "Product added")
    setOpen(false)
    if (!isEdit) {
      form.reset()
      setImage(undefined)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          isEdit ? (
            <Button variant="ghost" size="icon-sm" />
          ) : (
            <Button />
          )
        }
      >
        {isEdit ? (
          <>
            <Pencil className="size-4" />
            <span className="sr-only">Edit product</span>
          </>
        ) : (
          <>
            <Plus className="size-4" />
            Add Product
          </>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[min(48rem,calc(100%-2rem))]">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit product" : "Add product"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <ProductImageField
              savedUrl={product?.image_url ?? null}
              change={image}
              onChange={setImage}
            />
            <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2 md:grid-cols-3">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Item name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="hsn_code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>HSN code</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Nos / Box / Kg" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="supplier_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Supplier name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Received from" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <NumberField control={form.control} name="landing_cost" label="Landing cost (₹)" />
              <NumberField control={form.control} name="selling_cost" label="Selling cost (₹)" />
              <NumberField control={form.control} name="sgst_percent" label="SGST %" max={100} />
              <NumberField control={form.control} name="cgst_percent" label="CGST %" max={100} />
              <NumberField control={form.control} name="stock_qty" label="Stock qty" />
            </div>

            <SaveButton
              type="submit"
              isChanged={isDirty || image !== undefined}
              isSaving={isSaving}
            >
              {isEdit ? "Save changes" : "Add product"}
            </SaveButton>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
